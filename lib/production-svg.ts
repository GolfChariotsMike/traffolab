/**
 * LightBurn production SVG.
 *
 * User units are millimetres: width="60mm" and viewBox="0 0 60 20" describe
 * the same plate. If LightBurn asks for an SVG DPI, use 96 — that is the
 * setting Silhouette used. Black fill is engrave. Red stroke is the cut line.
 */

import {
  ENGRAVE_FONT_WEIGHT,
  LINE_HEIGHT,
  engraveLayout,
  serializeHoleCircles,
} from "@/lib/label-design";
import { engraveFontFamily } from "@/lib/engrave-fonts";
import type { PlateObject, StoredPlate } from "@/lib/orders";
import { platePurchaseOrder } from "@/lib/plate-po";

export const ENGRAVE_FILL = "#000000";
export const CUT_STROKE = "#FF0000";
/** Silhouette and LightBurn's unitless SVG fallback both use 96 DPI. */
export const LIGHTBURN_SVG_DPI = 96;

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function textAnchor(align: PlateObject["align"]) {
  if (align === "center") return "middle";
  if (align === "right") return "end";
  return "start";
}

/** Physical copies. `copy <= max(1, qty)` for finite qty, so 2.9 still yields two plates. */
export function plateCopyCount(qty: number) {
  if (!Number.isFinite(qty)) return 1;
  return Math.floor(Math.max(1, qty));
}

/** Plate-local engrave text. A parent transform can rotate it with the cut rectangle. */
export function serializeEngraveText(
  object: PlateObject,
  idSuffix = "",
  plate?: Pick<StoredPlate, "widthMm" | "heightMm" | "holes">
) {
  const laid = plate ? engraveLayout(object, plate) : object;
  const lines = laid.text.length > 0 ? laid.text.split("\n") : [""];
  const id = `engrave-${laid.id}${idSuffix}`;
  const step = laid.fontSize * LINE_HEIGHT;
  // One <text> per line with an absolute y. LightBurn ignores tspan dy, which stacked
  // every wrapped line on the first baseline.
  return lines
    .map((line, index) => {
      const y = Math.round((laid.y + index * step) * 1000) / 1000;
      const lineId = lines.length > 1 ? `${id}-line${index + 1}` : id;
      const weight = laid.fontWeight ?? ENGRAVE_FONT_WEIGHT;
      const family = engraveFontFamily(laid.fontFace);
      return `<text id="${escapeXml(lineId)}" x="${laid.x}" y="${y}" fill="${ENGRAVE_FILL}" stroke="none" font-family="${family}" font-size="${laid.fontSize}" font-weight="${weight}" text-anchor="${textAnchor(laid.align)}">${escapeXml(line || " ")}</text>`;
    })
    .join("");
}

export function serializeProductionSvg(
  plate: Pick<
    StoredPlate,
    "widthMm" | "heightMm" | "colourLabel" | "adhesive3m" | "objects" | "holes" | "po" | "location"
  >
) {
  const texts = plate.objects
    .map((object) => serializeEngraveText(object, "", plate))
    .join("\n    ");
  const holes = serializeHoleCircles(plate.holes, CUT_STROKE, 0.1);
  const material = plate.colourLabel
    ? `${plate.colourLabel}${plate.adhesive3m ? " · 3M adhesive" : ""}`
    : "unspecified laminate";
  const po = platePurchaseOrder(plate);
  const poNote = po
    ? `\n  <!-- Purchase order: ${po.replaceAll("--", "—").replaceAll("<", "").replaceAll(">", "")} -->`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${plate.widthMm}mm" height="${plate.heightMm}mm" viewBox="0 0 ${plate.widthMm} ${plate.heightMm}">${poNote}
  <!-- TraffLabels production file. 1 user unit = 1 mm. Document size is the ordered plate. -->
  <!-- LightBurn: if import asks for SVG DPI, use ${LIGHTBURN_SVG_DPI} (Silhouette used 96 DPI). -->
  <!-- Black fill ${ENGRAVE_FILL} = engrave (text). Red stroke ${CUT_STROKE} = outer cut line and any hole cuts. -->
  <!-- Laminate (not a laser colour): ${escapeXml(material)} -->
  <g id="engrave" data-layer="engrave">
    ${texts}
  </g>
  <g id="cut" data-layer="cut">
    <rect x="0" y="0" width="${plate.widthMm}" height="${plate.heightMm}" fill="none" stroke="${CUT_STROKE}" stroke-width="0.1"/>${holes ? `\n    ${holes}` : ""}
  </g>
</svg>
`;
}

export function plateFileSlug(text: string) {
  const first = text.split("\n")[0] ?? "";
  const slug = first
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "plate";
}

export type ProductionFile = {
  filename: string;
  svg: string;
};

/** One SVG per physical plate (qty is duplicated) so each cut file is exact W×H mm. */
export function productionFiles(orderNumber: number, plates: StoredPlate[]): ProductionFile[] {
  const files: ProductionFile[] = [];
  plates.forEach((plate, lineIndex) => {
    const svg = serializeProductionSvg(plate);
    const slug = plateFileSlug(plate.text);
    const copies = plateCopyCount(plate.qty);
    for (let copy = 1; copy <= copies; copy += 1) {
      const multi = plates.length > 1 || plate.qty > 1;
      const suffix = multi ? `-L${lineIndex + 1}-${copy}of${plate.qty}` : "";
      files.push({
        filename: `trafflabels-${orderNumber}${suffix}-${slug}.svg`,
        svg,
      });
    }
  });
  return files;
}

/** Admin download is a ZIP: nested sheets, a summary, and per-plate SVGs. */
export function productionDownloadKind(plates: Array<{ qty: number }>): "svg" | "zip" {
  return plates.length > 0 ? "zip" : "svg";
}
