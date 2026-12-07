import { connector, type Rect } from "./canvas-layout";
import { bounds } from "./canvas-organization";
import type { Edge } from "./model";

export type SpaceCoverTile = { rect: Rect; markup: string };
const width = 900, height = 450;
const imageData = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

function load(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(Error("No se pudo rasterizar el espacio."));
    img.src = url;
  });
}

const paintProperties = [
  "display","position","inset","box-sizing","width","height","min-height","max-height","min-width","max-width",
  "overflow","padding","margin","background","border","border-radius","box-shadow","outline","color",
  "font","font-weight","line-height","white-space","overflow-wrap","text-align","text-overflow",
  "flex-direction","flex","align-items","justify-content","gap","object-fit","clip-path","opacity","rotate",
  "stroke","stroke-width","stroke-dasharray","fill","accent-color",
];

/** Rasterize the canvas card DOM at a fixed thumbnail resolution, without fetching embedded sites. */
export async function captureSpaceCover(tiles: SpaceCoverTile[], edges: Edge[]) {
  if (!tiles.length) return "";
  const stage = document.createElement("div");
  stage.className = "space-capture-stage";
  stage.setAttribute("aria-hidden","true");
  stage.inert = true;
  const scene = document.createElement("div");
  scene.className = "space-capture-scene";
  stage.append(scene);

  const cards = tiles.map(({rect,markup}) => {
    const template = document.createElement("template");
    template.innerHTML = markup;
    const card = template.content.firstElementChild as HTMLElement;
    card.classList.add("space-capture-card");
    for (const el of card.querySelectorAll("video,audio,iframe,canvas")) {
      const placeholder = document.createElement("div");
      placeholder.className = "space-capture-media";
      placeholder.textContent = el.tagName === "AUDIO" ? "Audio" : el.tagName === "VIDEO" ? "Video" : "Vista previa";
      el.replaceWith(placeholder);
    }
    for (const img of card.querySelectorAll("img")) {
      if (!imageData.test(img.getAttribute("src") || "")) img.remove();
      else img.loading = "eager";
    }
    card.querySelectorAll("[data-spatial-file],[id]").forEach(el => {
      el.removeAttribute("data-spatial-file");
      el.removeAttribute("id");
    });
    card.style.position = "absolute";
    card.style.left = rect.x + "px";
    card.style.top = rect.y + "px";
    card.style.width = rect.width + "px";
    card.style.height = rect.height + "px";
    scene.append(card);
    return card;
  });

  document.body.append(stage);
  try {
    const images = cards.flatMap(card => Array.from(card.querySelectorAll("img")));
    await Promise.all(images.map(img => img.decode().catch(() => img.remove())));
    for (const card of cards) {
      // Preserve live checkbox state when serializing the cloned card to SVG.
      for (const box of card.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')) {
        const check = document.createElement("span");
        check.className = box.checked ? "space-capture-checked" : "space-capture-check";
        check.textContent = box.checked ? "✓" : "□";
        box.replaceWith(check);
      }
      for (const el of [card,...card.querySelectorAll<HTMLElement | SVGElement>("*")]) {
        const style = getComputedStyle(el);
        const computed = paintProperties.map(name => [name,style.getPropertyValue(name)] as const);
        for (const [name,value] of computed) if (value && !value.includes("url(")) el.style.setProperty(name,value);
      }
    }
    const rects = tiles.map(tile => tile.rect);
    const area = bounds(rects);
    const frameHeight = Math.min(area.height,Math.max(320,area.width * .75));
    const zoom = Math.min(1.35,(width-100)/Math.max(1,area.width),(height-64)/Math.max(1,frameHeight));
    const x = (width-area.width*zoom)/2-area.x*zoom;
    const y = (height-frameHeight*zoom)/2-area.y*zoom;
    const byId = new Map(rects.map(rect => [rect.id,rect]));
    const connections = edges.flatMap(edge => {
      const from = byId.get(edge.from),to = byId.get(edge.to);
      if (!from || !to) return [];
      return `<path d="${connector(from,to,edge.fromSide,edge.toSide).path}"/>`;
    }).join("");
    const markup = cards.map(card => new XMLSerializer().serializeToString(card)).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g transform="translate(${x} ${y}) scale(${zoom})" fill="none" stroke="#8797ae" stroke-width="2" stroke-dasharray="4 4">${connections}</g><foreignObject width="${width}" height="${height}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;overflow:hidden"><div style="position:relative;transform-origin:0 0;transform:translate(${x}px,${y}px) scale(${zoom})">${markup}</div></div></foreignObject></svg>`;
    const img = await load("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.drawImage(img,0,0);
    return canvas.toDataURL("image/webp",.87);
  } finally {
    stage.remove();
  }
}
