import assert from "node:assert/strict";
import { canonicalPlates, platesApprovalHash } from "./proofs";
import type { StoredPlate } from "./orders";
import {
  cleanPlatePo,
  groupPlatesByPurchaseOrder,
  parsePlatePos,
  platePurchaseOrder,
  platePoKey,
  purchaseOrderSummary,
} from "./plate-po";

const plate = (patch: Partial<StoredPlate> = {}): StoredPlate => ({
  widthMm: 40,
  heightMm: 20,
  qty: 1,
  unitCents: 400,
  lineCents: 400,
  colourPair: "yellow-black",
  colourLabel: "Yellow / black",
  adhesive3m: false,
  text: "MAIN",
  objects: [],
  ...patch,
});

assert.equal(platePurchaseOrder({ po: "186BANN" }), "PO# 186BANN");
assert.equal(platePurchaseOrder({ po: "PO# 186BANN" }), "PO# 186BANN");
assert.equal(platePurchaseOrder({ po: "  po #  186BANN  " }), "PO# 186BANN");
assert.equal(platePurchaseOrder({ location: "PO# 186BANN" }), "PO# 186BANN");
assert.equal(platePurchaseOrder({ location: "switch room PO# 190CANN" }), "PO# 190CANN");
assert.equal(platePurchaseOrder({ location: "DB room" }), "");
assert.equal(platePurchaseOrder({ location: "Workshop" }), "");
assert.equal(platePurchaseOrder({ po: "186BANN", location: "PO# 999OTHER" }), "PO# 186BANN");
assert.equal(platePoKey({ po: "PO# 186BANN" }), platePoKey({ location: "po# 186bann" }));
assert.equal(cleanPlatePo("x".repeat(81)), null);
assert.equal(parsePlatePos(["186BANN", ""]).ok, true);
assert.equal(parsePlatePos(["x".repeat(81)]).ok, false);

const mixed = [
  plate({ text: "AHU", qty: 2, location: "PO# 186BANN" }),
  plate({ text: "FCU", qty: 3, po: "186bann" }),
  plate({ text: "DB", qty: 1, location: "DB room" }),
  plate({ text: "PUMP", qty: 4, po: "190CANN" }),
];
const groups = groupPlatesByPurchaseOrder(mixed);
assert.ok(groups);
assert.deepEqual(
  groups?.map((group) => [group.label, group.qty, group.plates.map((item) => item.index)]),
  [
    ["PO# 186BANN", 5, [0, 1]],
    ["PO# 190CANN", 4, [3]],
    ["", 1, [2]],
  ]
);
assert.equal(
  purchaseOrderSummary(mixed),
  "PO# 186BANN · 5 plates, PO# 190CANN · 4 plates"
);
assert.equal(groupPlatesByPurchaseOrder([plate({ location: "DB room" })]), null);
assert.equal(purchaseOrderSummary([plate({ location: "Workshop" })]), "");

const bare = plate();
const located = plate({ location: "PO# 186BANN" });
assert.equal(platesApprovalHash([bare]), platesApprovalHash([{ ...bare, po: undefined }]));
assert.equal(platesApprovalHash([located]), platesApprovalHash([located]));
assert.notEqual(platesApprovalHash([bare]), platesApprovalHash([{ ...bare, po: "186BANN" }]));
assert.equal("po" in canonicalPlates([located])[0], false);
assert.equal(canonicalPlates([{ ...bare, po: "186BANN" }])[0].po, "186BANN");

console.log("lib/plate-po.test.ts: ok");
