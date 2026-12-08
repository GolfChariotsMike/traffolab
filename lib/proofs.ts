/**
 * Customer proof links. Pure helpers — no database.
 * The token is the access control. It is not the order id.
 */

import { createHash, randomBytes } from "node:crypto";
import {
  countryLabel,
  formatPerthDateTime,
  type SavedOrder,
  type ShippingAddress,
  type StoredPlate,
} from "@/lib/orders";
import { formatAud, SHIPPING_METHODS, type ShippingMethodId } from "@/lib/pricing";

export const PROOF_STATUSES = [
  "pending",
  "approved",
  "changes_requested",
  "superseded",
] as const;
export type ProofStatus = (typeof PROOF_STATUSES)[number];

/**
 * Checkbox the customer ticks. The amount is the GST-inclusive total for this proof.
 * Existing approvals keep whatever statement was stored with them.
 */
export function approvalStatement(totalIncGstCents: number) {
  return `I've checked the spelling, wording, sizes and quantities, and approve this proof and the total price of ${formatAud(totalIncGstCents)} inc GST for production.`;
}

export const PROOF_TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export class ProofSchemaError extends Error {
  constructor() {
    super("Proofs table is missing");
    this.name = "ProofSchemaError";
  }
}

export const PROOF_MIGRATION_HINT =
  "Proofs are not available until db/migrations/20261027_trafflabels_proofs.sql is applied.";

export type ProofRecord = {
  id: string;
  orderId: string;
  orderNumber: number;
  token: string;
  createdAt: string;
  status: ProofStatus;
  plates: StoredPlate[];
  platesHash: string;
  customerName: string;
  shipping: ShippingAddress;
  invoiceUrl: string;
  approvedName: string;
  approvedAt: string | null;
  approvedIp: string;
  approvedUserAgent: string;
  approvalStatement: string;
  /** GST-inclusive total in cents, stored when the customer approves. Null until then. */
  approvedTotalCents: number | null;
  changeComment: string;
  changeRequestedAt: string | null;
  changeIp: string;
  changeUserAgent: string;
};

export type ProofSummaryState =
  | "not_sent"
  | "awaiting"
  | "approved"
  | "changes_requested"
  | "superseded";

export type ProofSummary = {
  state: ProofSummaryState;
  token: string | null;
  createdAt: string | null;
  approvedName: string;
  approvedAt: string | null;
  changeComment: string;
  changeRequestedAt: string | null;
  invoiceUrl: string;
};

export const EMPTY_PROOF_SUMMARY: ProofSummary = {
  state: "not_sent",
  token: null,
  createdAt: null,
  approvedName: "",
  approvedAt: null,
  changeComment: "",
  changeRequestedAt: null,
  invoiceUrl: "",
};

export type PlateGroup = {
  location: string;
  plates: Array<{ plate: StoredPlate; index: number }>;
};

export type ProofDecisionInput =
  | { action: "approve"; name: string; ip: string; userAgent: string }
  | { action: "changes"; comment: string; ip: string; userAgent: string };

export type ProofDecisionResult =
  | { ok: true; proof: ProofRecord; changed: boolean }
  | { ok: false; code: "not_found" | "superseded" | "closed" };

export function newProofToken() {
  return randomBytes(32).toString("base64url");
}

export function isProofToken(value: string) {
  return PROOF_TOKEN_RE.test(value);
}

export function proofPath(token: string) {
  return `/proof/${token}`;
}

/** Plate fields that change what is cut or how the proof is grouped. Prices are excluded. */
export function canonicalPlates(plates: StoredPlate[]) {
  return plates.map((plate) => ({
    widthMm: plate.widthMm,
    heightMm: plate.heightMm,
    qty: plate.qty,
    text: plate.text,
    location: (plate.location ?? "").trim(),
    ...((plate.po ?? "").replace(/\s+/g, " ").trim()
      ? { po: (plate.po ?? "").replace(/\s+/g, " ").trim() }
      : {}),
    colourPair: plate.colourPair,
    adhesive3m: plate.adhesive3m === true,
    objects: plate.objects.map((object) => ({
      text: object.text,
      x: object.x,
      y: object.y,
      fontSize: object.fontSize,
      align: object.align,
      ...(object.fontWeight === 700 ? { fontWeight: 700 as const } : {}),
      ...(object.fontFace === "condensed" ? { fontFace: "condensed" as const } : {}),
    })),
    ...(Array.isArray(plate.holes) && plate.holes.length > 0
      ? {
          holes: plate.holes.map((hole) => ({
            cx: hole.cx,
            cy: hole.cy,
            diameterMm: hole.diameterMm,
          })),
        }
      : {}),
    ...(typeof plate.uniformTextMm === "number" ? { uniformTextMm: plate.uniformTextMm } : {}),
    ...(plate.uniformTextSize === true && typeof plate.uniformTextMm !== "number"
      ? { uniformTextSize: true as const }
      : {}),
  }));
}

export function platesApprovalHash(plates: StoredPlate[]) {
  return createHash("sha256").update(JSON.stringify(canonicalPlates(plates))).digest("hex");
}

export function platesMatchProof(orderPlates: StoredPlate[], proof: Pick<ProofRecord, "plates" | "platesHash">) {
  return (
    platesApprovalHash(orderPlates) === proof.platesHash &&
    platesApprovalHash(proof.plates) === proof.platesHash
  );
}

export type ProofPriceLine = {
  widthMm: number;
  heightMm: number;
  qty: number;
  unitCents: number;
  lineCents: number;
};

export type ProofPriceSummary = {
  lines: ProofPriceLine[];
  platesCents: number;
  shippingCents: number;
  shippingLabel: string;
  /** Plates plus shipping. This is the order's stored total when that total is present. */
  exGstCents: number;
  gstCents: number;
  totalIncGstCents: number;
  /** True when the plate lines plus shipping equal the stored order total. */
  matchesOrderTotal: boolean;
};

/**
 * Checkout and manual orders store GST-exclusive cents: plate unitCents × qty,
 * plus shipping, with no tax added. TraffLabels is GST registered, so a proof
 * shows 10% GST on that stored total. Prices are not part of the plate hash,
 * so showing them does not supersede a proof that was already sent.
 */
export function gstOnExclusiveCents(exGstCents: number) {
  if (!Number.isInteger(exGstCents) || exGstCents <= 0) return 0;
  return Math.round(exGstCents / 10);
}

function wholeCents(value: unknown): number | null {
  if (typeof value === "string" && /^-?\d+$/.test(value)) {
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  if (typeof value !== "number" || !Number.isInteger(value) || !Number.isSafeInteger(value)) {
    return null;
  }
  return value;
}

export function postageLabel(shippingMethodId: ShippingMethodId) {
  const method = SHIPPING_METHODS.find((item) => item.id === shippingMethodId);
  return method ? `${method.label} postage` : "Postage";
}

export function proofPriceSummary(
  plates: StoredPlate[],
  order: Pick<SavedOrder, "shippingMethodId" | "shippingCents" | "subtotalCents" | "totalCents">
): ProofPriceSummary {
  const grouped = new Map<string, ProofPriceLine>();
  for (const plate of plates) {
    const unitCents = wholeCents(plate.unitCents) ?? 0;
    const qty = wholeCents(plate.qty) ?? 0;
    const key = `${plate.widthMm}\0${plate.heightMm}\0${unitCents}`;
    const lineCents = unitCents * qty;
    const existing = grouped.get(key);
    if (existing) {
      existing.qty += qty;
      existing.lineCents += lineCents;
    } else {
      grouped.set(key, {
        widthMm: plate.widthMm,
        heightMm: plate.heightMm,
        qty,
        unitCents,
        lineCents,
      });
    }
  }
  const lines = [...grouped.values()].sort((a, b) => {
    const area = a.widthMm * a.heightMm - b.widthMm * b.heightMm;
    if (area !== 0) return area;
    if (a.widthMm !== b.widthMm) return a.widthMm - b.widthMm;
    return a.unitCents - b.unitCents;
  });
  const platesCents = lines.reduce((sum, line) => sum + line.lineCents, 0);
  const shippingCents = wholeCents(order.shippingCents) ?? 0;
  const computedExGst = platesCents + shippingCents;
  const storedTotal = wholeCents(order.totalCents);
  const hasStoredTotal = storedTotal != null && storedTotal >= 0;
  // The order total is the GST-exclusive amount checkout stored (plates + shipping).
  // Use it as the GST base so the approved figure matches that record.
  const exGstCents = hasStoredTotal ? storedTotal : computedExGst;
  const gstCents = gstOnExclusiveCents(exGstCents);
  return {
    lines,
    platesCents,
    shippingCents,
    shippingLabel: postageLabel(order.shippingMethodId),
    exGstCents,
    gstCents,
    totalIncGstCents: exGstCents + gstCents,
    matchesOrderTotal: !hasStoredTotal || storedTotal === computedExGst,
  };
}

export function formatProofSizeLine(line: ProofPriceLine) {
  return `${line.widthMm} × ${line.heightMm} mm × ${line.qty} @ ${formatAud(line.unitCents)} = ${formatAud(line.lineCents)}`;
}

export function formatProofShippingLine(summary: Pick<ProofPriceSummary, "shippingLabel" | "shippingCents">) {
  return `${summary.shippingLabel} ${formatAud(summary.shippingCents)}`;
}

export function proofSummary(order: SavedOrder, proof: ProofRecord | null): ProofSummary {
  if (!proof) return { ...EMPTY_PROOF_SUMMARY };
  const base: ProofSummary = {
    state: "awaiting",
    token: proof.token,
    createdAt: proof.createdAt,
    approvedName: proof.approvedName,
    approvedAt: proof.approvedAt,
    changeComment: proof.changeComment,
    changeRequestedAt: proof.changeRequestedAt,
    invoiceUrl: proof.invoiceUrl,
  };
  if (proof.status === "superseded" || !platesMatchProof(order.plates, proof)) {
    return { ...base, state: "superseded" };
  }
  if (proof.status === "approved") return { ...base, state: "approved" };
  if (proof.status === "changes_requested") return { ...base, state: "changes_requested" };
  return base;
}

/** Shown in the admin and returned by the cut-file route while a proof is open. */
export const CUT_FILE_HOLD_MESSAGE = "Waiting for customer proof approval";

/**
 * Cut files stay available when no proof was sent, and again once the current
 * proof is approved and still matches the plates. Pending, changes requested,
 * and superseded proofs hold the download.
 */
export function cutFileDownloadHold(summary: Pick<ProofSummary, "state"> | null | undefined) {
  if (!summary || summary.state === "not_sent" || summary.state === "approved") return null;
  return CUT_FILE_HOLD_MESSAGE;
}

/** Shown where plate editors were, and returned when a save would change them. */
export const PROOF_PLATE_LOCK_MESSAGE = "Locked: proof sent to customer";

/**
 * Pending, approved, and changes-requested proofs are still the customer's copy.
 * Not-yet-sent and superseded orders can be edited and given a new link.
 */
export function proofBlocksPlateEdits(
  summary: Pick<ProofSummary, "state"> | null | undefined
) {
  return (
    summary?.state === "awaiting" ||
    summary?.state === "approved" ||
    summary?.state === "changes_requested"
  );
}

export function proofStatusText(summary: ProofSummary) {
  if (summary.state === "not_sent") return "Not sent";
  if (summary.state === "awaiting") return "Awaiting approval";
  if (summary.state === "approved") {
    const when = summary.approvedAt ? formatPerthDateTime(summary.approvedAt) : "";
    const name = summary.approvedName || "the customer";
    return when ? `Approved by ${name} on ${when} (Perth)` : `Approved by ${name}`;
  }
  if (summary.state === "changes_requested") {
    const comment = summary.changeComment.trim();
    return comment ? `Changes requested — ${comment}` : "Changes requested";
  }
  return "Superseded — send a new proof";
}

export function groupPlates(plates: StoredPlate[]): PlateGroup[] {
  const groups: PlateGroup[] = [];
  const indexByKey = new Map<string, number>();
  plates.forEach((plate, index) => {
    const location = (plate.location ?? "").trim();
    const key = location.toLocaleLowerCase("en-AU");
    const existing = indexByKey.get(key);
    if (existing === undefined) {
      indexByKey.set(key, groups.length);
      groups.push({ location, plates: [{ plate, index }] });
    } else {
      groups[existing].plates.push({ plate, index });
    }
  });
  const named = groups.filter((group) => group.location);
  if (named.length === 0) return groups;
  const unnamed = groups.filter((group) => !group.location);
  return [...named, ...unnamed];
}

export function proofAddressLines(shipping: ShippingAddress) {
  return [
    shipping.line1,
    shipping.line2,
    [shipping.city, shipping.state, shipping.postalCode].filter(Boolean).join(" "),
    countryLabel(shipping.country),
  ]
    .map((line) => line.trim())
    .filter(Boolean);
}

/** https URL on stripe.com or a stripe.com subdomain. Blank is allowed. */
export function cleanInvoiceUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.length > 500) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host !== "stripe.com" && !host.endsWith(".stripe.com")) return null;
  return url.toString();
}

export function cleanApproverName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim();
  if (name.length < 3 || name.length > 120) return null;
  if (!/^[\p{L}\p{M}][\p{L}\p{M}'. -]*[\p{L}\p{M}.]$/u.test(name)) return null;
  const words = name.split(" ").filter(Boolean);
  if (words.length < 2) return null;
  return name;
}

export function cleanChangeComment(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const comment = value.replace(/\r\n/g, "\n").trim();
  if (!comment || comment.length > 2000) return null;
  return comment;
}

export function requestClientMeta(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = (forwarded.split(",")[0] || request.headers.get("x-real-ip") || "")
    .trim()
    .slice(0, 200);
  const userAgent = (request.headers.get("user-agent") ?? "").trim().slice(0, 500);
  return { ip, userAgent };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function proofNotificationCopy(input: {
  kind: "approved" | "changes";
  orderNumber: number;
  customerName: string;
  actorName: string;
  comment: string;
  at: string;
  proofUrl: string;
  ip: string;
  userAgent: string;
  totalIncGstCents?: number | null;
}) {
  const when = formatPerthDateTime(input.at);
  const who = input.customerName || "Customer";
  const subject =
    input.kind === "approved"
      ? `TraffLabels proof approved — order #${input.orderNumber}`
      : `TraffLabels proof changes requested — order #${input.orderNumber}`;
  const lead =
    input.kind === "approved"
      ? `${input.actorName} approved the proof for ${who} (order #${input.orderNumber}) on ${when} (Perth).`
      : `${who} requested changes on the proof for order #${input.orderNumber} on ${when} (Perth).`;
  const approvedTotal =
    input.kind === "approved" && input.totalIncGstCents != null
      ? `Approved total: ${formatAud(input.totalIncGstCents)} inc GST`
      : "";
  const lines = [
    lead,
    "",
    input.kind === "changes" ? `Comment: ${input.comment}` : `Approved name: ${input.actorName}`,
    ...(approvedTotal ? [approvedTotal] : []),
    "",
    `Proof: ${input.proofUrl}`,
    `IP: ${input.ip || "(not recorded)"}`,
    `Browser: ${input.userAgent || "(not recorded)"}`,
    "",
    "This notice went to the workshop only. The customer was not emailed.",
  ];
  const text = lines.filter((line, index) => !(line === "" && lines[index - 1] === "")).join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#12151a;">
<p>${escapeHtml(lead)}</p>
${
  input.kind === "changes"
    ? `<p style="white-space:pre-wrap;">${escapeHtml(input.comment)}</p>`
    : `<p>Approved name: ${escapeHtml(input.actorName)}</p>${
        approvedTotal ? `<p>${escapeHtml(approvedTotal)}</p>` : ""
      }`
}
<p><a href="${escapeHtml(input.proofUrl)}">Open the proof</a></p>
<p style="color:#64748b;font-size:13px;">IP: ${escapeHtml(input.ip || "(not recorded)")}<br>Browser: ${escapeHtml(input.userAgent || "(not recorded)")}</p>
<p style="color:#64748b;font-size:13px;">This notice went to the workshop only. The customer was not emailed.</p>
</div>`;
  return { subject, text, html };
}
