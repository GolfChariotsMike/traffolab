/**
 * Purchase order on a TraffLabels plate.
 *
 * Future orders store the number on `po`. Older orders, including Glacier Air
 * jobs, put it in `location` as text such as "PO# 186BANN". Read `po` first.
 * A plain location such as "DB room" is not a purchase order.
 *
 * Invoice lines (PR #44) should call `platePurchaseOrder` for the same string.
 */

export const PO_MAX = 80;

const PO_IN_TEXT = /po\s*#\s*([^\s,;]+)/i;
const PO_PREFIX = /^po\s*#\s*/i;

export type PlatePoSource = {
  po?: string | null;
  location?: string | null;
};

/** Trimmed purchase-order text, or "" when blank. Null when it is not usable text. */
export function cleanPlatePo(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const po = value.replace(/\s+/g, " ").trim();
  if (po.length > PO_MAX) return null;
  return po;
}

export function parsePlatePos(
  value: unknown
): { ok: true; pos: string[] } | { ok: false; error: string } {
  if (!Array.isArray(value)) {
    return { ok: false, error: "Purchase orders must be a list." };
  }
  if (value.length > 500) {
    return { ok: false, error: "Too many purchase orders." };
  }
  const pos: string[] = [];
  for (const item of value) {
    const po = cleanPlatePo(item);
    if (po === null) {
      return { ok: false, error: "Each purchase order must be 80 characters or fewer." };
    }
    pos.push(po);
  }
  return { ok: true, pos };
}

function collapse(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

/** Token after a leading "PO#", or the whole string when it has no prefix. */
function poToken(value: string) {
  return collapse(value.replace(PO_PREFIX, ""));
}

function poFromLocation(location: string | null | undefined) {
  const text = collapse(location ?? "");
  if (!text) return "";
  const match = text.match(PO_IN_TEXT);
  return match?.[1] ? collapse(match[1]) : "";
}

/**
 * Purchase-order token for grouping. Dedicated `po` wins.
 * Empty when this plate has no purchase order.
 */
export function platePoToken(plate: PlatePoSource) {
  const dedicated = collapse(plate.po ?? "");
  if (dedicated) return poToken(dedicated);
  return poToken(poFromLocation(plate.location));
}

/** Case-insensitive grouping key. Empty when the plate has no purchase order. */
export function platePoKey(plate: PlatePoSource) {
  const token = platePoToken(plate);
  return token ? token.toLocaleLowerCase("en-AU") : "";
}

/** Label for the board and cut-file notes, e.g. "PO# 186BANN". */
export function platePurchaseOrder(plate: PlatePoSource) {
  const token = platePoToken(plate);
  return token ? `PO# ${token}` : "";
}

export type PurchaseOrderGroup<T> = {
  key: string;
  label: string;
  qty: number;
  plates: Array<{ plate: T; index: number }>;
};

/**
 * Groups in first-seen order. Plates with no purchase order stay in one
 * trailing group. Returns null when no plate has a purchase order, so a
 * board can keep its flat list.
 */
export function groupPlatesByPurchaseOrder<T extends PlatePoSource & { qty: number }>(
  plates: T[]
): PurchaseOrderGroup<T>[] | null {
  const groups: PurchaseOrderGroup<T>[] = [];
  const indexByKey = new Map<string, number>();
  let any = false;
  plates.forEach((plate, index) => {
    const key = platePoKey(plate);
    const label = platePurchaseOrder(plate);
    if (label) any = true;
    const qty = Number.isFinite(plate.qty) ? plate.qty : 0;
    const existing = indexByKey.get(key);
    if (existing === undefined) {
      indexByKey.set(key, groups.length);
      groups.push({ key, label, qty, plates: [{ plate, index }] });
    } else {
      groups[existing].qty += qty;
      groups[existing].plates.push({ plate, index });
    }
  });
  if (!any) return null;
  const named = groups.filter((group) => group.label);
  const unnamed = groups.filter((group) => !group.label);
  return [...named, ...unnamed];
}

/** One line, e.g. "PO# 186BANN · 12 plates, PO# 190CANN · 4 plates". */
export function purchaseOrderSummary(plates: Array<PlatePoSource & { qty: number }>) {
  const groups = groupPlatesByPurchaseOrder(plates);
  if (!groups) return "";
  return groups
    .filter((group) => group.label)
    .map((group) => {
      const noun = group.qty === 1 ? "plate" : "plates";
      return `${group.label} · ${group.qty} ${noun}`;
    })
    .join(", ");
}

/** Drop `po` when blank so stored JSON and proof hashes stay unchanged. */
export function withStoredPo<T extends { po?: string }>(plate: T, po: string): T {
  if (!po) {
    if (!plate.po) return plate;
    const next = { ...plate };
    delete next.po;
    return next;
  }
  if (plate.po === po) return plate;
  return { ...plate, po };
}
