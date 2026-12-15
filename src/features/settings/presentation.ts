import {
  palettes,
  portraits,
  type Presentation,
} from "../../../services/payload/src/features/profile/presentation";
import { escape } from "@/components/ui/html";
import { profileCard, avatar } from "./profile-card";

type Api = (path: string, init?: RequestInit) => Promise<any>;
const labels = {
  initials: "Iniciales",
  rizo: "Rizos",
  onda: "Ondas y lentes",
  corto: "Corte corto y lentes",
  largo: "Cabello largo",
  lila: "Lila y mandarina",
  menta: "Menta y violeta",
  rosa: "Rosa y coral",
  cielo: "Cielo y petróleo",
};
export async function installPresentation(
  root: HTMLElement,
  api: Api,
  name: string,
) {
  const panel = document.createElement("section");
  panel.id = "practice";
  panel.innerHTML = '<p role="status">Cargando tu presentación…</p>';
  root.prepend(panel);
  let data;
  try {
    data = await api("practice-profile");
  } catch {
    panel.innerHTML =
      '<p role="alert">Tu presentación no está disponible en este momento. <button type="button" class="text-button">Reintentar</button></p>';
    panel.querySelector("button")!.onclick = () => {
      panel.remove();
      void installPresentation(root, api, name);
    };
    return;
  }
  const value: Presentation = data.presentation ?? {
    name: name.slice(0, 80),
    portrait: "initials",
    palette: "lila",
    bio: "",
    approach: "",
    specialties: "",
    pronouns: "",
  };
  const choices = (key: "palette" | "portrait", options: readonly string[]) =>
    options
      .map(
        (option) =>
          `<button type="button" data-choice="${key}" value="${option}" aria-label="${labels[option as keyof typeof labels]}" title="${labels[option as keyof typeof labels]}" aria-pressed="${option === value[key]}" ${key === "palette" ? 'data-practice="' + option + '"' : ""}>${key === "portrait" ? avatar({ name: value.name, portrait: option as Presentation["portrait"] }) : ""}</button>`,
      )
      .join("");
  panel.innerHTML = `<header><h2>Tu forma de atender</h2><p>Elige cómo presentarte en tu página de reservas.</p></header>
 <form id="practice-form">
 <div class="practice-fields">
 <div class="practice-pair"><label>Nombre visible<input required name="name" maxlength="80" value="${escape(value.name)}"></label>
 <label>Pronombres · opcional<input name="pronouns" maxlength="32" placeholder="Ella, él, elle…" value="${escape(value.pronouns)}"></label></div>
 <label>Presentación breve<textarea rows="2" name="bio" maxlength="160" placeholder="¿A quiénes acompañas en tu consulta?">${escape(value.bio)}</textarea></label>
 <label>Enfoque terapéutico<textarea rows="2" name="approach" maxlength="300" placeholder="Ej. Trabajo desde la terapia sistémica, explorando tus vínculos y tu entorno.">${escape(value.approach)}</textarea></label>
 <label>Áreas de especialización<textarea rows="2" name="specialties" maxlength="300" placeholder="Ej. Ansiedad, duelo, terapia afirmativa LGBTQ+…">${escape(value.specialties)}</textarea></label>
 <div class="practice-choices"><fieldset><legend>Avatar</legend>${choices("portrait", portraits)}</fieldset><fieldset><legend>Paleta</legend>${choices("palette", palettes)}</fieldset></div>
 </div>
 <aside><h3>Vista previa para pacientes</h3><div id="practice-preview"></div></aside>
 <footer>
 <label><input type="checkbox" name="published" ${data.published ? "checked" : ""}>Mostrar esta presentación en mi página de reservas</label>
 <p>Al guardar, todos los campos que completes serán visibles si activas esta opción. Puedes dejar en blanco todo salvo el nombre.</p>
 <div><button class="button primary" type="submit"></button>
 ${data.slug ? `<a href="/reservar/${encodeURIComponent(data.slug)}" target="_blank" rel="noopener">Ver página de reservas ↗</a>` : '<a href="/app/agendamiento/reservas-publicas">Configurar página de reservas</a>'}</div>
 <p role="status"></p></footer></form>`;
  const form = panel.querySelector("form")!;
  const check = form.querySelector<HTMLInputElement>("[name=published]")!;
  const save = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  const refresh = (dirty = true) => {
    const fields = new FormData(form);
    for (const key of [
      "name",
      "pronouns",
      "bio",
      "approach",
      "specialties",
    ] as const)
      value[key] = String(fields.get(key) || "").trim();
    form.querySelector("#practice-preview")!.innerHTML = profileCard(value);
    form.querySelector("[value=initials]")!.innerHTML = avatar({
      ...value,
      portrait: "initials",
    });
    form.dataset.practice = value.palette;
    save.textContent = check.checked
      ? data.slug
        ? "Guardar y publicar"
        : "Mostrar cuando active la página"
      : data.published
        ? "Guardar y ocultar"
        : "Guardar borrador";
    if (dirty) status.textContent = "Cambios sin guardar";
  };
  form.oninput = () => refresh();
  form.querySelectorAll<HTMLButtonElement>("[data-choice]").forEach(
    (button) =>
      (button.onclick = () => {
        const key = button.dataset.choice!;
        form
          .querySelectorAll<HTMLButtonElement>("[data-choice=" + key + "]")
          .forEach((other) =>
            other.setAttribute("aria-pressed", String(other === button)),
          );
        Object.assign(value, { [key]: button.value });
        refresh();
      }),
  );
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    if (!value.name) {
      status.textContent = "Escribe un nombre visible.";
      return;
    }
    const published = check.checked;
    save.disabled = true;
    status.textContent = "Guardando…";
    try {
      const result = await api("practice-profile", {
        method: "POST",
        body: JSON.stringify({
          revision: data.revision,
          published,
          presentation: value,
        }),
      });
      data.revision = result.revision;
      data.published = published;
      if (status.textContent === "Guardando…")
        status.textContent = published
          ? data.slug
            ? "Presentación publicada."
            : "Se mostrará cuando actives tu página."
          : "Borrador guardado. Solo tú puedes verlo.";
      refresh(false);
    } catch (error) {
      status.textContent =
        error instanceof Error
          ? error.message
          : "No pudimos guardar tu presentación.";
    } finally {
      save.disabled = false;
    }
  };
  refresh(false);
}
