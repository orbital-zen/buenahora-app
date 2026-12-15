import { escape } from "@/components/ui/html";
import type { Presentation } from "../../../services/payload/src/features/profile/presentation";

export function avatar({
  portrait,
  name,
}: Pick<Presentation, "portrait" | "name">) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();
  if (portrait === "initials")
    return '<span aria-hidden="true">' + escape(initials || "✦") + "</span>";
  const [skin, hair, style] = {
    rizo: [
      "#b86941",
      "#2a1d28",
      "M22 71Q4 68 13 51Q1 34 20 29Q16 13 34 16Q44 0 57 13Q78 7 78 26Q98 31 87 49Q98 64 78 72Z",
    ],
    onda: [
      "#f0aa78",
      "#843c29",
      "M19 72Q6 60 19 45Q14 16 41 14Q76 1 79 35Q78 50 90 58Q85 76 68 77Z",
    ],
    corto: [
      "#82452f",
      "#201d27",
      "M25 49L20 26L29 27L25 16L43 19L51 8L57 17Q89 8 74 49Z",
    ],
    largo: ["#ffc9a1", "#242235", "M12 90L20 39Q21 9 52 11Q78 12 80 40L91 94Z"],
  }[portrait];
  return `<svg aria-hidden="true" viewBox="0 0 100 100" fill="${skin}" stroke="#241a21" stroke-width="1.7" stroke-linecap="round">
  <path fill="${hair}" d="${style}"/><path fill="var(--flower)" d="M8 105Q14 76 50 76T92 105Z"/>
  <path d="M42 60L40 77Q51 89 60 77L58 60"/><circle cx="28" cy="49" r="6"/><circle cx="72" cy="49" r="6"/>
  <path d="M27 41Q27 20 50 21T73 41Q72 71 50 71T27 41"/>
  <path fill="${hair}" stroke="none" d="${portrait === "largo" ? "M24 42L24 21H76V44L54 30L51 39H28Z" : portrait === "rizo" ? "M22 42V19H76V43Q63 40 65 31Q56 40 47 32Q37 41 34 32Z" : "M22 41L24 22Q67 2 77 31L74 46L62 27Q43 39 22 41"}"/>
  <path fill="none" d="M35 44l7 -1M57 43l7 1M39 49v2M61 49v2M50 50l-2 5h3M45 60q5 5 11 -1"/>
  ${["corto", "onda"].includes(portrait) ? '<g fill="none"><circle cx="39" cy="50" r="8"/><circle cx="61" cy="50" r="8"/><path d="M47 49h6"/></g>' : ""}</svg>`;
}

export function profileCard(value: Presentation) {
  const { name, bio, pronouns, approach, specialties, palette } = value;
  const detail = (title: string, content: string) =>
    content
      ? `<div class="practice-detail"><strong>${title}</strong><p>${escape(content)}</p></div>`
      : "";
  return `<div class="practice-card" data-practice="${escape(palette)}">
 <svg class="practice-cover" aria-hidden="true" viewBox="0 0 480 144" preserveAspectRatio="xMidYMid slice">
 <g fill="none" stroke="#24212b" stroke-width="1.2"><ellipse cx="202" cy="78" rx="296" ry="61" transform="rotate(-24 202 78)"/><ellipse cx="222" cy="92" rx="330" ry="82" transform="rotate(-24 222 92)"/><ellipse cx="246" cy="91" rx="359" ry="105" transform="rotate(-24 246 91)"/></g>
 <g fill="var(--flower)"><circle cx="95" cy="50" r="24"/>${Array.from({ length: 7 }, (_, i) => `<ellipse cx="380" cy="84" rx="18" ry="76" transform="rotate(${(i * 180) / 7} 380 84)"/>`).join("")}</g>
 <circle cx="380" cy="84" r="23"/><circle cx="380" cy="84" r="10" fill="white"/><circle cx="244" cy="67" r="10"/>
 <path fill="white" d="M158 11Q158 34 135 35Q158 36 158 59Q159 36 182 35Q159 34 158 11"/></svg>
 <div class="practice-copy"><div class="practice-id"><div class="practice-avatar">${avatar(value)}</div>${pronouns ? `<span>${escape(pronouns)}</span>` : ""}</div>
 <h2>${escape(name || "Tu nombre")}</h2>${bio ? `<p>${escape(bio)}</p>` : ""}
 ${detail("Enfoque terapéutico", approach)}${detail("Áreas de especialización", specialties)}</div></div>`;
}
