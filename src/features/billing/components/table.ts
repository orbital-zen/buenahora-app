import {escape} from "@/components/ui/html";
import {currency,statusLabels} from "@/lib/api/contracts";
export function documentTable(rows: any[]) {
  return rows.length
    ? `<table><thead><tr><th>Documento</th><th>Folio</th><th>Estado</th><th>Monto</th></tr></thead><tbody>${rows.map((d) => `<tr><td><button class="text-button" data-document="${Number(d.id)}">Tipo ${Number(d.type)}</button></td><td>${escape(d.folio || "Sin folio")}</td><td>${escape(statusLabels[d.state] || d.state)}${d.environment === "certification" ? " · Certificación" : ""}</td><td>${escape(currency(Number(d.amount)))}</td></tr>`).join("")}</tbody></table>`
    : '<p class="widget-description">No hay documentos en el período consultado.</p>';
}
