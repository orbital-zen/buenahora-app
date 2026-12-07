import { EditorState, Prec, type Range } from "@codemirror/state";
import { EditorView, Decoration, keymap, WidgetType } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { autocompletion, completionStatus, pickedCompletion, startCompletion, type Completion } from "@codemirror/autocomplete";
import { noteImageCount, noteImageLimit, uid, validNoteImage, type Page } from "@/lib/saas/model";
import { clipboardImageFiles, normalizeCanvasImageFile, prepareCanvasScreenshot } from "@/lib/saas/canvas-image";
import { uiIcon } from "@/lib/saas/icons";
import { matchesSearch, searchRelevance } from "@/lib/saas/search";
import { sanitizeRichText } from "@/lib/saas/rich-text";
import { noteSource, noteSyntax, noteMarkdownLimit, renderNoteMarkdown, wikiDestination, wikiKey, wikiPattern, sameScope, noteImagePattern, noteImageReferences, noteBodyHeadingLevel, noteBodyHeadings } from "@/lib/saas/note-markdown";

type EditorOptions = {
  note: Page;
  pages: () => Page[];
  editable: boolean;
  save: (title: string, source: string, images: Page["images"]) => void;
  notify: (message: string) => void;
  open: (id: string) => void;
  create: (title: string) => Page | undefined;
};
const styles: Record<string,string> = {
  StrongEmphasis:"note-md-strong", Emphasis:"note-md-emphasis", Strikethrough:"note-md-strike",
  InlineCode:"note-md-code", CodeText:"note-md-code", Link:"note-md-link", Blockquote:"note-md-quote",
};
const punctuation = new Set(["EmphasisMark","StrikethroughMark","CodeMark","HeaderMark","QuoteMark"]);

class InlineWidget extends WidgetType {
  constructor(readonly text: string, readonly style: string) { super(); }
  eq(other: InlineWidget) { return this.text === other.text && this.style === other.style; }
  toDOM() {
    const span = document.createElement("span");
    span.className = this.style;
    span.textContent = this.text;
    return span;
  }
}

class ImageWidget extends WidgetType {
  constructor(readonly data: string, readonly label: string) { super(); }
  eq(other:ImageWidget) { return this.data === other.data && this.label === other.label; }
  toDOM() {
    const img = document.createElement("img");
    img.src = this.data;
    img.alt = this.label;
    img.className = "note-image-block";
    img.decoding = "async";
    return img;
  }
}

const bodyStart = (state:EditorState) => state.doc.line(2).from;
function slashQuery(state: EditorState, position: number) {
  if (position < bodyStart(state)) return null;
  const line = state.doc.lineAt(position);
  const match = /^\s*\/([^/\n]*)$/.exec(state.sliceDoc(line.from,position));
  return match && {from:line.from + line.text.indexOf("/"), query:match[1]};
}

function livePreview(state: EditorState, images: NonNullable<Page["images"]>) {
  const first = state.doc.line(1);
  const body = bodyStart(state);
  const active = state.selection.ranges.map(range => ({
    from:state.doc.lineAt(range.from).from, to:state.doc.lineAt(range.to).to,
  }));
  const decorations: Range<Decoration>[] = [
    Decoration.line({class:"note-title-line",attributes:{role:"heading","aria-level":"1"}}).range(first.from),
  ];
  const hidden = (from: number, to: number) => !active.some(range => from <= range.to && to >= range.from);
  const source = state.sliceDoc(body);
  if (!source) decorations.push(Decoration.widget({
    widget:new InlineWidget("Escribe o usa / para insertar un bloque","note-placeholder"),
    side:1,
  }).range(body));
  noteSyntax.parse(source).iterate({enter(node) {
    const {name} = node;
    const from = node.from + body, to = node.to + body;
    if (name === "Image") {
      const match = noteImagePattern.exec(state.sliceDoc(from,to));
      const data = match && images[match[2]];
      if (match && validNoteImage(data)) {
        const line = state.doc.lineAt(from);
        const block = line.from === from && line.to === to;
        if (!block || hidden(from,to)) {
          decorations.push(Decoration.replace({widget:new ImageWidget(data,match[1]),block}).range(from,to));
          return false;
        }
      }
    }
    const heading = /^(?:ATX|Setext)Heading([1-6])$/.exec(name);
    if (heading) {
      const level = String(noteBodyHeadingLevel(Number(heading[1])));
      decorations.push(Decoration.line({
        class:"note-md-heading note-md-h" + level,
        attributes:{role:"heading","aria-level":level},
      }).range(state.doc.lineAt(from).from));
    } else if (styles[name] && to > from) {
      decorations.push(Decoration.mark({class:styles[name]}).range(from,to));
    }
    if (!hidden(from,to)) return;
    if (punctuation.has(name) && node.node.parent?.name !== "FencedCode") {
      const end = name === "HeaderMark" && state.sliceDoc(to,to+1) === " " ? to + 1 : to;
      decorations.push(Decoration.replace({}).range(from,end));
    } else if (name === "WikiLink") {
      const [,title,label] = wikiPattern.exec(state.sliceDoc(from,to))!;
      decorations.push(Decoration.replace({widget:new InlineWidget(label || title,"note-md-link")}).range(from,to));
      return false;
    } else if (name === "ListMark" && /^[-*+]$/.test(state.sliceDoc(from,to))) {
      decorations.push(Decoration.replace({widget:new InlineWidget("•","note-md-marker")}).range(from,to));
    } else if (name === "TaskMarker") {
      decorations.push(Decoration.replace({widget:new InlineWidget(state.sliceDoc(from,to).includes(" ") ? "☐" : "☑","note-md-marker")}).range(from,to));
    }
  }});
  return Decoration.set(decorations, true);
}

export function mountNoteEditor(host: HTMLElement, options: EditorOptions) {
  const {note} = options;
  const initial = noteSource(note);
  const images = {...note.images};
  const preview = host.querySelector<HTMLElement>(".note-reading")!;
  const surface = host.querySelector<HTMLElement>(".note-editing")!;
  const scoped = () => options.pages().filter(page => page.id !== note.id && sameScope(note,page));
  const follow = (title: string) => {
    const existing = wikiDestination(note,title,options.pages());
    if (existing) { options.open(existing.id); return; }
    if (scoped().some(page => wikiKey(page.title) === wikiKey(title))) return;
    const created = options.create(title);
    if (created) options.open(created.id);
  };
  if (!options.editable) {
    preview.querySelector<HTMLElement>(".note-reading-body")!.innerHTML =
      note.markdown === undefined && note.bodyHtml ? noteBodyHeadings(sanitizeRichText(note.bodyHtml)) : renderNoteMarkdown(initial,true,images);
    for (const link of preview.querySelectorAll<HTMLButtonElement>("[data-wiki-title]")) {
      const title = link.dataset.wikiTitle!;
      link.disabled = !wikiDestination(note,title,options.pages());
      link.onclick = () => follow(title);
    }
    preview.querySelectorAll<HTMLInputElement>('input[type="checkbox"]').forEach(input => input.disabled = true);
    return {destroy:() => {},focus:() => {},focusTitle:() => {}};
  }

  const picker = host.querySelector<HTMLInputElement>("[data-note-image-input]")!;
  let alive = true;
  const pending = new Set<{at:number}>();
  function pickImage(view:EditorView) {
    picker.onchange = () => {
      if (picker.files?.length) void insertImages(view,[...picker.files]);
      picker.value = "";
    };
    picker.click();
  }

  async function insertImages(view: EditorView, files: File[]) {
    const anchor = {at:Math.max(bodyStart(view.state),view.state.doc.lineAt(view.state.selection.main.head).to)};
    pending.add(anchor);
    function attachedCount() {
      const references = noteImageReferences(view.state.sliceDoc(bodyStart(view.state)));
      return new Set(references.filter(image => images[image.id]).map(image => image.id)).size;
    }
    try {
      for (const file of files) {
        const image = normalizeCanvasImageFile(file);
        if (!image) { options.notify("Elige una imagen PNG, JPG, WebP, GIF o BMP."); continue; }
        if (attachedCount() >= noteImageCount) { options.notify("Esta nota admite hasta ocho imágenes."); break; }
        const data = await prepareCanvasScreenshot(image,{maxSide:1600,maxLength:noteImageLimit});
        if (!alive) return;
        if (!validNoteImage(data) || attachedCount() >= noteImageCount) break;
        const id = uid();
        const label = image.name.replace(/[\[\]\n\\]/g," ").slice(0,120) || "Imagen";
        const markdown = `![${label}](orbital-image:${id})`;
        const at = view.state.doc.lineAt(Math.max(bodyStart(view.state),anchor.at)).to;
        const insert = (view.state.doc.lineAt(at).length ? "\n" : "") + markdown + "\n";
        if (view.state.doc.length - bodyStart(view.state) + insert.length > noteMarkdownLimit) {
          options.notify("La nota alcanzó su límite de texto.");
          break;
        }
        images[id] = data;
        view.dispatch({changes:{from:at,insert},selection:{anchor:at+insert.length},scrollIntoView:true});
        view.focus();
      }
    } catch (error) {
      if (alive) options.notify(error instanceof Error && !(error instanceof DOMException) ? error.message : "No pudimos abrir la imagen.");
    } finally { pending.delete(anchor); }
  }

  const editing = new EditorView({
    parent:surface,
    doc:note.title.replace(/\s*\n\s*/g," ") + "\n" + initial,
    extensions:[
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({"aria-label":"Contenido","data-entity-field":"body","data-note-editor-content":""}),
      EditorView.decorations.compute(["doc","selection"], state => livePreview(state,images)),
      EditorState.phrases.of({Completions:"Sugerencias de notas"}),
      history(),
      EditorState.changeFilter.of(transaction => {
        if (!transaction.docChanged) return true;
        const doc = transaction.newDoc, old = transaction.startState.doc;
        const title = doc.line(1).length;
        const body = doc.length - title - 1;
        return doc.lines >= 2 && title <= Math.max(140,old.line(1).length) &&
          body <= Math.max(noteMarkdownLimit,old.length-old.line(1).length-1);
      }),
      autocompletion({
        override:[context => {
          if (context.pos < bodyStart(context.state)) return null;
          const slash = slashQuery(context.state,context.pos);
          const offset = bodyStart(context.state);
          const syntax = noteSyntax.parse(context.state.sliceDoc(offset)).resolveInner(context.pos-offset,-1);
          for (let parent: typeof syntax | null = syntax; parent; parent = parent.parent)
            if (["InlineCode","FencedCode","CodeBlock","Link"].includes(parent.name)) return null;
          if (slash) {
            const blocks = [
              ["Imagen","Foto captura screenshot","","image"],
              ["Enlazar nota","Enlace vínculo interno","[[","link"],
              ["Texto","Párrafo","","page"],["Título 2","Encabezado","## ","page"],
              ["Título 3","Encabezado","### ","page"],["Título 4","Encabezado","#### ","page"],
              ["Lista con viñetas","Lista","- ","list"],["Lista numerada","Lista ordenada","1. ","list"],
              ["Casilla","Tarea checklist","- [ ] ","check"],["Cita","Cita","> ","page"],
              ["Código","Bloque de código","\`\`\`\n\n\`\`\`","page"],
              ["Separador","Línea horizontal","---\n","minus"],
            ];
            const options: Completion[] = blocks.filter(([name,detail]) => matchesSearch(slash.query,name,detail)).map(([label,detail,text,type]) => ({
              label,detail,type,apply(view,option,start,end) {
                const cursor = start + (label === "Código" ? 4 : text.length);
                view.dispatch({
                  changes:{from:start,to:end,insert:text},
                  selection:{anchor:cursor},
                  annotations:pickedCompletion.of(option),
                });
                if (type === "image") pickImage(view);
                if (type === "link") startCompletion(view);
              },
            }));
            return options.length ? {from:slash.from,to:context.pos,options,filter:false} : null;
          }
          const token = context.matchBefore(/\[\[[^\[\]\n|]{0,140}/);
          if (!token || context.state.sliceDoc(token.from-1,token.from) === "\\") return null;
          const query = token.text.slice(2).trim();
          const eligible = scoped().filter(page => !/[[\]|\n]/.test(page.title));
          const candidates: Completion[] = eligible.filter(page => matchesSearch(query,page.title))
            .sort((a,b) => searchRelevance(query,b.title)-searchRelevance(query,a.title))
            .slice(0,12).map(page => ({label:page.title,apply:"[[" + page.title + "]]"}));
          if (query && !eligible.some(page => wikiKey(page.title) === wikiKey(query))) {
            candidates.push({label:query,detail:" · Crear nota",apply(view,_option,from,to) {
              const created = options.create(query);
              if (created) view.dispatch({changes:{from,to,insert:"[[" + created.title + "]]"},selection:{anchor:from+created.title.length+4}});
            }});
          }
          return candidates.length ? {from:token.from,to:token.to,options:candidates,filter:false} : null;
        }],
        maxRenderedOptions:8,
        icons:false,
        addToOptions:[{position:0,render(completion) {
          const icon = document.createElement("span");
          icon.className = "note-command-icon";
          icon.setAttribute("aria-hidden","true");
          icon.innerHTML = uiIcon(completion.type || "link",16);
          return icon;
        }}],
        interactionDelay:0,
      }),
      Prec.high(keymap.of([
        ...[["Mod-b","**"],["Mod-i","*"]].map(([key,marker]) => ({key,run(view: EditorView) {
          const selection = view.state.selection.main;
          if (selection.from < bodyStart(view.state)) return false;
          const text = view.state.sliceDoc(selection.from,selection.to);
          const insert = marker + text + marker;
          view.dispatch({
            changes:{from:selection.from,to:selection.to,insert},
            selection:{anchor:selection.from+marker.length,head:selection.to+marker.length},
          });
          return true;
        }})),
        ...["Backspace","Delete"].map(key => ({key,run(view: EditorView) {
          const selection = view.state.selection.main;
          if (!selection.empty) return false;
          if (key === "Backspace" && selection.head === bodyStart(view.state)) return true;
          if (selection.head < bodyStart(view.state)) return key === "Delete" && selection.head === bodyStart(view.state)-1;
          const line = view.state.doc.lineAt(selection.head);
          const marker = /^\s*(?:[-+*]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/.exec(line.text);
          if (!marker || selection.head !== line.from + marker[0].length) return false;
          const syntax = noteSyntax.parse(view.state.sliceDoc(bodyStart(view.state))).resolveInner(selection.head-bodyStart(view.state),-1);
          for (let parent: typeof syntax | null = syntax; parent; parent = parent.parent)
            if (["FencedCode","CodeBlock"].includes(parent.name)) return false;
          view.dispatch({changes:{from:line.from,to:selection.head}});
          return true;
        }})),
        {key:"Enter",run(view) {
          if (completionStatus(view.state) === "active") return false;
          const selection = view.state.selection.main;
          if (!selection.empty) return false;
          if (selection.head < bodyStart(view.state)) {
            view.dispatch({selection:{anchor:bodyStart(view.state)},scrollIntoView:true});
            return true;
          }
          const line = view.state.doc.lineAt(selection.head);
          const match = /^(\s*)([-+*]|(\d+)[.)])([ \t]+)(\[[ xX]\][ \t]+)?(.*)$/.exec(line.text);
          if (!match || selection.head !== line.to) return false;
          let syntax = noteSyntax.parse(view.state.sliceDoc(bodyStart(view.state))).resolveInner(line.from - bodyStart(view.state) + match[1].length + 1,-1);
          while (syntax.parent && syntax.name !== "ListItem") syntax = syntax.parent;
          if (syntax.name !== "ListItem") return false;
          if (!match[6].trim()) view.dispatch({changes:{from:line.from,to:line.to}});
          else {
            const prefix = match[3] ? Number(match[3]) + 1 + match[2].at(-1)! : match[2];
            const insert = "\n" + match[1] + prefix + match[4] + (match[5] ? "[ ] " : "");
            view.dispatch({changes:{from:line.to,insert},selection:{anchor:line.to+insert.length}});
          }
          return true;
        }},
      ])),
      keymap.of([...defaultKeymap,...historyKeymap]),
      EditorView.updateListener.of(update => {
        if (!update.docChanged && (update.focusChanged || update.selectionSet)) {
          const {view} = update;
          // The menu also opens when the caret returns to an existing slash query.
          if (view.hasFocus && slashQuery(update.state,update.state.selection.main.head)) queueMicrotask(() => {
            const {state} = view;
            if (alive && view.hasFocus && !completionStatus(state) && state.selection.main.empty &&
                slashQuery(state,state.selection.main.head)) startCompletion(view);
          });
        }
        if (!update.docChanged) return;
        for (const anchor of pending) anchor.at = update.changes.mapPos(anchor.at,1);
        const body = update.state.sliceDoc(bodyStart(update.state));
        const attached: NonNullable<Page["images"]> = {};
        for (const {id} of noteImageReferences(body)) {
          if (images[id] && Object.keys(attached).length < noteImageCount) attached[id] = images[id];
        }
        options.save(update.state.doc.line(1).text.trim(),body,attached);
      }),
      EditorView.domEventHandlers({
        pointerdown(_event,view) {
          view.dom.dataset.pointerFocus = "";
        },
        blur(_event,view) {
          delete view.dom.dataset.pointerFocus;
        },
        paste(event,view) {
          const images = clipboardImageFiles(event.clipboardData);
          if (!images.length) return false;
          event.preventDefault();
          void insertImages(view,images);
          return true;
        },
        click(event,view) {
          if (!(event.metaKey || event.ctrlKey)) return false;
          const pos = view.posAtCoords({x:event.clientX,y:event.clientY});
          if (pos === null) return false;
          const offset = bodyStart(view.state);
          if (pos < offset) return false;
          const source = view.state.sliceDoc(offset);
          const ref = noteSyntax.parse(source).resolveInner(pos-offset,1);
          if (ref.name !== "WikiLink") return false;
          follow(wikiPattern.exec(source.slice(ref.from,ref.to))![1].trim());
          return true;
        },
      }),
    ],
  });
  preview.hidden = true;
  surface.hidden = false;
  return {
    destroy() { alive = false; editing.destroy(); },
    focus() { editing.focus(); },
    focusTitle() {
      editing.dispatch({selection:{anchor:0,head:editing.state.doc.line(1).to}});
      editing.focus();
    },
  };
}
