"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, Download, X } from "lucide-react";
import { CutFilePreview } from "@/components/admin/cut-file-preview";
import { ImportOrderDialog } from "@/components/admin/import-order-dialog";
import { OrderCosts } from "@/components/admin/order-costs";
import { Button } from "@/components/ui/button";
import {
  applyFixedTextSize,
  applyUniformTextSize,
  layoutLegendAtFont,
  restoreIndividualLegendFit,
  uniformTextGroups,
} from "@/lib/label-design";
import {
  ORDER_STATUSES,
  adminOrderUpdateBody,
  cleanUniformTextMm,
  countryLabel,
  formatOrderDate,
  formatPerthDateTime,
  formatPostage,
  orderItemCount,
  plateSizeSummary,
  paymentSourceLabel,
  stripeDashboardPaymentUrl,
  type OrderStatus,
  type SavedOrder,
} from "@/lib/orders";
import {
  CUT_FILE_HOLD_MESSAGE,
  EMPTY_PROOF_SUMMARY,
  PROOF_PLATE_LOCK_MESSAGE,
  cutFileDownloadHold,
  proofBlocksPlateEdits,
  proofPath,
  proofPriceSummary,
  proofStatusText,
  type ProofSummary,
} from "@/lib/proofs";
import { invoiceBoardState, invoiceStatusLabel } from "@/lib/invoice";
import {
  groupPlatesByPurchaseOrder,
  platePurchaseOrder,
  purchaseOrderSummary,
  type PurchaseOrderGroup,
} from "@/lib/plate-po";
import { SHIPPING_METHODS, formatAud } from "@/lib/pricing";
import { proofPlateSvg } from "@/lib/proof-plate";
import { productionDownloadKind } from "@/lib/production-svg";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<OrderStatus, string> = {
  NEW: "bg-[#fee100] text-[#12151a]",
  CUT: "bg-[#e0a100] text-[#1a1404]",
  "READY TO SHIP": "bg-[#8eb7ff] text-[#0c1b33]",
  SHIPPED: "bg-[#3ddc97] text-[#06281a]",
};

function shippingLabel(id: SavedOrder["shippingMethodId"]) {
  return SHIPPING_METHODS.find((method) => method.id === id)?.label ?? id;
}

function previewPlates(
  plates: SavedOrder["plates"],
  locations: string[],
  pos: string[],
  uniform: boolean,
  fixedMm: number | null
) {
  const located = plates.map((plate, index) => ({
    ...plate,
    location: locations[index] ?? plate.location ?? "",
    po: pos[index] ?? plate.po ?? "",
  }));
  if (uniform && fixedMm != null) return applyFixedTextSize(located, fixedMm);
  if (uniform) return applyUniformTextSize(located);
  if (located.some((plate) => plate.uniformTextSize === true || plate.uniformTextMm != null)) {
    return restoreIndividualLegendFit(located);
  }
  return located;
}

function orderPlateItem(
  plate: SavedOrder["plates"][number],
  index: number,
  source: string,
  fixedMm: number | null,
  location: string,
  onLocation: (value: string) => void,
  po: string,
  onPo: (value: string) => void,
  editable: boolean
) {
  const fitted = fixedMm != null ? layoutLegendAtFont(source, plate, fixedMm) : null;
  const overflows = fitted != null && !fitted.fits;
  return (
    <li key={source + "-" + index} className="flex gap-3 text-sm">
      <span
        className={
          overflows
            ? "mt-0.5 shrink-0 border-2 border-amber-300 bg-white [&_svg]:h-auto [&_svg]:w-full"
            : "mt-0.5 shrink-0 border border-white/20 bg-white [&_svg]:h-auto [&_svg]:w-full"
        }
        style={{ width: Math.min(220, Math.max(72, plate.widthMm * 4)) }}
        dangerouslySetInnerHTML={{ __html: proofPlateSvg(plate) }}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{source.split("\n")[0] || "Untitled plate"}</span>
        <span className="block text-xs text-white/50">
          {plate.widthMm} × {plate.heightMm} mm · {plate.colourLabel}
          {plate.adhesive3m ? " · 3M adhesive" : ""} · qty {plate.qty} · {formatAud(plate.unitCents)}{" "}
          each · {formatAud(plate.lineCents)}
        </span>
        {overflows ? (
          <p role="alert" className="mt-1 text-xs font-medium text-amber-200">
            Does not fit at {fixedMm} mm, even on three lines. The text was not shrunk.
          </p>
        ) : null}
        {editable ? (
          <span className="mt-2 flex flex-col gap-2">
            <label className="flex flex-col gap-1 text-xs text-white/55">
              Purchase order
              <input
                value={po}
                onChange={(event) => onPo(event.target.value)}
                placeholder="e.g. 186BANN"
                maxLength={80}
                className="h-8 rounded-lg border border-white/15 bg-black px-2 text-sm text-paper"
              />
            </label>
            {!po.trim() && platePurchaseOrder({ location }) ? (
              <span className="text-xs text-white/45">
                Location still has {platePurchaseOrder({ location })}. Saving a purchase order here
                replaces that for sorting.
              </span>
            ) : null}
            <label className="flex flex-col gap-1 text-xs text-white/55">
              Location
              <input
                value={location}
                onChange={(event) => onLocation(event.target.value)}
                placeholder="e.g. DB room"
                maxLength={80}
                className="h-8 rounded-lg border border-white/15 bg-black px-2 text-sm text-paper"
              />
            </label>
          </span>
        ) : platePurchaseOrder({ po, location }) || location ? (
          <span className="mt-2 block text-xs text-white/55">
            {platePurchaseOrder({ po, location }) ? (
              <span className="block">PO: {platePurchaseOrder({ po, location })}</span>
            ) : null}
            {location ? <span className="block">Location: {location}</span> : null}
          </span>
        ) : null}
      </span>
    </li>
  );
}

function PlateGroups({
  plates,
  groups,
  sourceText,
  fixedMm,
  locationAt,
  onLocation,
  poAt,
  onPo,
  editable,
}: {
  plates: SavedOrder["plates"];
  groups: PurchaseOrderGroup<SavedOrder["plates"][number]>[] | null;
  sourceText: (index: number) => string;
  fixedMm: number | null;
  locationAt: (index: number, plate: SavedOrder["plates"][number]) => string;
  onLocation: (index: number, value: string) => void;
  poAt: (index: number, plate: SavedOrder["plates"][number]) => string;
  onPo: (index: number, value: string) => void;
  editable: boolean;
}) {
  const renderPlate = (plate: SavedOrder["plates"][number], index: number) =>
    orderPlateItem(
      plate,
      index,
      sourceText(index),
      fixedMm,
      locationAt(index, plate),
      (value) => onLocation(index, value),
      poAt(index, plate),
      (value) => onPo(index, value),
      editable
    );

  if (!groups) {
    return (
      <ul id="order-plate-list" className="mt-2 flex flex-col gap-3">
        {plates.map((plate, index) => renderPlate(plate, index))}
      </ul>
    );
  }

  return (
    <div id="order-plate-list" className="mt-3 flex flex-col gap-4">
      {groups.map((group) => (
        <section key={group.key || "no-po"}>
          <h4 className="text-xs font-semibold tracking-wide text-[#fee100] uppercase">
            {group.label || "No purchase order"}
            <span className="ml-2 font-normal tracking-normal text-white/50 normal-case">
              {group.qty} {group.qty === 1 ? "plate" : "plates"}
            </span>
          </h4>
          <ul className="mt-2 flex flex-col gap-3">
            {group.plates.map(({ plate, index }) => renderPlate(plate, index))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function InvoiceCell({ order }: { order: SavedOrder }) {
  if (order.paymentSource !== "manual" && !order.stripeInvoiceId) {
    return <span className="text-white/45">Paid online</span>;
  }
  const state = invoiceBoardState(order);
  const label = invoiceStatusLabel(state);
  const tone =
    state === "paid"
      ? "text-[#3ddc97]"
      : state === "overdue" || state === "payment_failed" || state === "error"
        ? "text-red-300"
        : "text-white/80";
  if (order.stripeInvoiceUrl && state !== "none" && state !== "error") {
    return (
      <a
        href={order.stripeInvoiceUrl}
        target="_blank"
        rel="noreferrer"
        className={cn(tone, "underline-offset-2 hover:underline")}
      >
        {label}
      </a>
    );
  }
  return <span className={tone}>{label}</span>;
}

function InvoicePanel({
  order,
  proof,
  invoiceCc,
  invoicing,
  actionError,
  actionMessage,
  onCcChange,
  onSend,
}: {
  order: SavedOrder;
  proof: ProofSummary;
  invoiceCc: string;
  invoicing: boolean;
  actionError: string | null;
  actionMessage: string | null;
  onCcChange: (value: string) => void;
  onSend: () => void;
}) {
  const manual = order.paymentSource === "manual";
  const state = invoiceBoardState(order);
  const approved = proof.state === "approved";
  const price = approved ? proofPriceSummary(order.plates, order) : null;
  const canSend = manual && approved && !order.stripeInvoiceId;
  const retry = canSend && Boolean(order.stripeInvoiceError?.trim());
  const storedError = order.stripeInvoiceError?.trim() || "";
  return (
    <section className="mt-5 border border-white/10 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Tax invoice</h3>
        <span className="text-xs text-white/55">{invoiceStatusLabel(state)}</span>
      </div>
      {manual ? (
        <label className="mt-3 flex flex-col gap-1.5 text-sm">
          Invoice copy emails
          <textarea
            value={invoiceCc}
            onChange={(event) => onCcChange(event.target.value)}
            rows={2}
            placeholder="accounts@example.com"
            className="rounded-lg border border-white/15 bg-black px-3 py-2"
          />
        </label>
      ) : null}
      <p className="mt-2 text-xs text-white/45">
        {manual
          ? "Stripe emails the customer. These addresses, such as accounts payable, get a short copy with the invoice link."
          : "Paid online at checkout. A tax invoice is not sent."}
      </p>
      {price ? (
        <p className="mt-2 text-sm">
          {formatAud(price.totalIncGstCents)} inc GST ({formatAud(price.gstCents)} GST)
        </p>
      ) : null}
      {order.stripeInvoiceNumber ? (
        <p className="mt-2 text-sm text-white/80">{order.stripeInvoiceNumber}</p>
      ) : null}
      {order.stripeInvoiceDueAt && state !== "paid" ? (
        <p className="mt-1 text-xs text-white/55">Due {formatOrderDate(order.stripeInvoiceDueAt)}</p>
      ) : null}
      <div className="mt-2 flex flex-col gap-1 text-sm">
        {order.stripeInvoiceUrl ? (
          <a
            className="text-[#fee100] underline-offset-2 hover:underline"
            href={order.stripeInvoiceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Hosted invoice
          </a>
        ) : null}
        {order.stripeInvoicePdfUrl ? (
          <a
            className="text-[#fee100] underline-offset-2 hover:underline"
            href={order.stripeInvoicePdfUrl}
            target="_blank"
            rel="noreferrer"
          >
            Invoice PDF
          </a>
        ) : null}
      </div>
      {manual && !approved && !order.stripeInvoiceId ? (
        <p className="mt-2 text-sm text-white/70">
          A tax invoice is sent when the customer approves the proof. Approvals from before this
          was automatic stay unbilled until you send one.
        </p>
      ) : null}
      {storedError && storedError !== actionError ? (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {storedError}
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" className="mt-2 text-sm text-red-300">
          {actionError}
        </p>
      ) : null}
      {actionMessage ? (
        <p role="status" className="mt-2 text-sm text-[#3ddc97]">
          {actionMessage}
        </p>
      ) : null}
      {canSend ? (
        <Button
          type="button"
          className="mt-3 bg-[#fee100] text-[#12151a] hover:bg-[#ffe866]"
          disabled={invoicing}
          onClick={onSend}
        >
          {invoicing ? "Sending…" : retry ? "Retry invoice" : "Send invoice"}
        </Button>
      ) : null}
    </section>
  );
}

function OrderFileCell({
  order,
  downloadHold,
}: {
  order: SavedOrder;
  downloadHold: string | null;
}) {
  const files = order.customCutFiles ?? [];
  const kind = productionDownloadKind(order.plates);
  const label =
    files.length > 0
      ? `Download cut file for order ${order.orderNumber}`
      : `Download ${kind === "zip" ? "ZIP" : "SVG"} for order ${order.orderNumber}`;
  if (downloadHold) {
    return (
      <div
        className="flex max-w-[11rem] flex-col items-start gap-1"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          disabled
          className="inline-flex size-8 cursor-not-allowed items-center justify-center rounded-full bg-white/10 text-white/35"
          aria-label={`${downloadHold}. Download unavailable for order ${order.orderNumber}`}
          title={downloadHold}
        >
          <Download className="size-4" />
        </button>
        <span className="text-[11px] leading-snug text-white/50">{CUT_FILE_HOLD_MESSAGE}</span>
      </div>
    );
  }
  return (
    <a
      href={`/api/admin/orders/${order.orderNumber}/files/`}
      className="inline-flex size-8 items-center justify-center rounded-full bg-[#fee100] text-[#12151a] hover:bg-[#ffe866]"
      aria-label={label}
      title={files.length > 0 ? files.map((file) => file.filename).join(", ") : undefined}
      onClick={(event) => event.stopPropagation()}
    >
      <Download className="size-4" />
    </a>
  );
}

function CustomCutFilePanel({
  order,
  downloadHold,
  platesLocked,
  onOrder,
}: {
  order: SavedOrder;
  downloadHold: string | null;
  platesLocked: boolean;
  onOrder: (order: SavedOrder) => void;
}) {
  const files = order.customCutFiles ?? [];
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [addAnother, setAddAnother] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = fileRef.current;
    const file = input?.files?.[0];
    if (!file) {
      setError("Choose an SVG, LightBurn, or zip file.");
      setMessage(null);
      return;
    }
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("note", note);
      body.set("mode", files.length > 0 && addAnother ? "add" : "replace");
      const response = await fetch(`/api/admin/orders/${order.orderNumber}/cut-files/`, {
        method: "POST",
        body,
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: SavedOrder;
      } | null;
      if (!response.ok || !payload?.ok || !payload.order) {
        setError(payload?.error || "Could not attach that cut file.");
        setUploading(false);
        return;
      }
      onOrder(payload.order);
      setMessage(files.length > 0 && !addAnother ? "Cut file replaced." : "Cut file attached.");
      setNote("");
      setAddAnother(false);
      if (input) input.value = "";
      setUploading(false);
    } catch {
      setError("Could not attach that cut file.");
      setUploading(false);
    }
  }

  async function removeFile(filename: string) {
    setRemoving(filename);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${order.orderNumber}/cut-files/`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: SavedOrder;
      } | null;
      if (!response.ok || !payload?.ok || !payload.order) {
        setError(payload?.error || "Could not remove that cut file.");
        setRemoving(null);
        return;
      }
      onOrder(payload.order);
      setMessage("Cut file removed. Downloads use the auto-generated file again.");
      setRemoving(null);
    } catch {
      setError("Could not remove that cut file.");
      setRemoving(null);
    }
  }

  return (
    <>
    <CutFilePreview orderNumber={order.orderNumber} downloadHold={downloadHold} />
    <section className="mt-4 rounded-lg border border-white/15 p-3">
      <h3 className="text-sm font-semibold">Custom cut file</h3>
      {files.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-2">
          {files.map((file) => (
            <li key={file.path}>
              <p className="font-mono text-xs break-all text-paper">{file.filename}</p>
              {file.note ? <p className="mt-1 text-sm text-white/80">{file.note}</p> : null}
              <button
                type="button"
                className="mt-1 text-xs text-white/55 underline decoration-white/30 underline-offset-2 hover:text-white"
                disabled={removing === file.filename}
                onClick={() => void removeFile(file.filename)}
              >
                {removing === file.filename ? "Removing…" : "Remove"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-white/60">
          No hand-made file. The yellow download builds an Arial zip from the plate text.
        </p>
      )}
      {platesLocked ? (
        <p className="mt-3 text-sm text-white/70">
          Plate and text edits are locked while a proof is out. Cut files can still be attached or
          replaced.
        </p>
      ) : null}
      <form className="mt-3 flex flex-col gap-3" onSubmit={(event) => void onSubmit(event)}>
        <label className="flex flex-col gap-1.5 text-sm">
          SVG, LightBurn, or zip
          <input
            ref={fileRef}
            type="file"
            accept=".svg,.lbrn,.lbrn2,.zip,image/svg+xml,application/xml,application/zip"
            className="text-sm text-white/80 file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-paper"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Note for the workshop
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={500}
            placeholder="Logo + Gadugi Bold. Open in LightBurn with the font installed."
            className="h-10 rounded-lg border border-white/15 bg-black px-3"
          />
        </label>
        {files.length > 0 ? (
          <label className="flex items-start gap-2 text-sm text-white/70">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-[#fee100]"
              checked={addAnother}
              onChange={(event) => setAddAnother(event.target.checked)}
            />
            <span>Add alongside the current file. Leave this off to replace it.</span>
          </label>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="text-sm text-[#3ddc97]">
            {message}
          </p>
        ) : null}
        <Button
          type="submit"
          className="bg-[#fee100] text-[#12151a] hover:bg-[#ffe866]"
          disabled={uploading}
        >
          {uploading ? "Saving…" : files.length > 0 && !addAnother ? "Replace cut file" : "Attach cut file"}
        </Button>
      </form>
    </section>
    </>
  );
}

function proofColumnLabel(summary: ProofSummary | undefined) {
  switch (summary?.state) {
    case "awaiting":
      return "Awaiting";
    case "approved":
      return "Approved";
    case "changes_requested":
      return "Changes";
    case "superseded":
      return "Superseded";
    default:
      return "Not sent";
  }
}

export function OrdersBoard({
  initialOrders,
  initialProofs,
  storeError,
  proofNotice,
  signedInEmail,
}: {
  initialOrders: SavedOrder[];
  initialProofs: Record<string, ProofSummary>;
  storeError: string | null;
  proofNotice: string | null;
  signedInEmail?: string;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [proofs, setProofs] = useState(initialProofs);
  const [filter, setFilter] = useState<OrderStatus | "ALL">("ALL");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [status, setStatus] = useState<OrderStatus>("NEW");
  const [note, setNote] = useState("");
  const [trackingLink, setTrackingLink] = useState("");
  const [locations, setLocations] = useState<string[]>([]);
  const [pos, setPos] = useState<string[]>([]);
  const [invoiceUrl, setInvoiceUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [creatingProof, setCreatingProof] = useState(false);
  const [proofError, setProofError] = useState<string | null>(null);
  const [proofMessage, setProofMessage] = useState<string | null>(null);
  const [copiedProof, setCopiedProof] = useState(false);
  const [origin, setOrigin] = useState("");
  const [uniformText, setUniformText] = useState(false);
  const [uniformTextMm, setUniformTextMm] = useState("");
  const [platesOpen, setPlatesOpen] = useState(false);
  const [invoiceCc, setInvoiceCc] = useState("");
  const [invoicing, setInvoicing] = useState(false);
  const [invoiceActionError, setInvoiceActionError] = useState<string | null>(null);
  const [invoiceActionMessage, setInvoiceActionMessage] = useState<string | null>(null);

  const visible = useMemo(
    () => (filter === "ALL" ? orders : orders.filter((order) => order.status === filter)),
    [orders, filter]
  );
  const selected = orders.find((order) => order.orderNumber === selectedId) ?? null;

  function openOrder(order: SavedOrder) {
    setSelectedId(order.orderNumber);
    setStatus(order.status);
    setNote(order.note);
    setTrackingLink(order.trackingLink);
    setLocations(order.plates.map((plate) => plate.location ?? ""));
    setPos(order.plates.map((plate) => plate.po ?? ""));
    setUniformText(order.uniformTextSize === true || order.uniformTextMm != null);
    setUniformTextMm(order.uniformTextMm != null ? String(order.uniformTextMm) : "");
    setPlatesOpen(false);
    setInvoiceUrl("");
    setSaveError(null);
    setSaved(false);
    setCopied(false);
    setProofError(null);
    setProofMessage(null);
    setCopiedProof(false);
    setInvoiceCc((order.invoiceCcEmails ?? []).join(", "));
    setInvoicing(false);
    setInvoiceActionError(null);
    setInvoiceActionMessage(null);
    setOrigin(window.location.origin);
  }

  function closeOrder() {
    setSelectedId(null);
    setSaveError(null);
    setSaved(false);
  }

  async function copyAddress(order: SavedOrder) {
    const text = formatPostage({
      shipping: order.shipping,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function saveOrder() {
    if (!selected) return;
    const built = adminOrderUpdateBody({
      platesLocked: proofBlocksPlateEdits(
        proofs[String(selected.orderNumber)] ?? EMPTY_PROOF_SUMMARY
      ),
      status,
      note,
      trackingLink,
      locations,
      pos,
      uniformText,
      uniformTextMm,
      invoiceCc,
    });
    if (!built.ok) {
      setSaveError(built.error);
      setSaved(false);
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/admin/orders/${selected.orderNumber}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(built.body),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: SavedOrder;
        proof?: ProofSummary | null;
      } | null;
      if (!response.ok || !payload?.ok || !payload.order) {
        setSaveError(payload?.error || "Could not update the order.");
        setSaving(false);
        return;
      }
      const savedOrder = payload.order;
      setOrders((current) =>
        current.map((order) =>
          order.orderNumber === savedOrder.orderNumber ? savedOrder : order
        )
      );
      setLocations(savedOrder.plates.map((plate) => plate.location ?? ""));
      setPos(savedOrder.plates.map((plate) => plate.po ?? ""));
      setUniformText(savedOrder.uniformTextSize === true || savedOrder.uniformTextMm != null);
      setUniformTextMm(savedOrder.uniformTextMm != null ? String(savedOrder.uniformTextMm) : "");
      setInvoiceCc((savedOrder.invoiceCcEmails ?? []).join(", "));
      if (payload.proof) {
        setProofs((current) => ({
          ...current,
          [String(savedOrder.orderNumber)]: payload.proof!,
        }));
      }
      setSaved(true);
      setSaving(false);
      router.refresh();
    } catch {
      setSaveError("Could not update the order.");
      setSaving(false);
    }
  }

  async function createProof() {
    if (!selected) return;
    if (proofBlocksPlateEdits(proofs[String(selected.orderNumber)] ?? EMPTY_PROOF_SUMMARY)) {
      setProofError(PROOF_PLATE_LOCK_MESSAGE);
      return;
    }
    setCreatingProof(true);
    setProofError(null);
    setProofMessage(null);
    setCopiedProof(false);
    try {
      const response = await fetch(`/api/admin/orders/${selected.orderNumber}/proof/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceUrl, plateLocations: locations, platePos: pos }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: SavedOrder;
        proof?: ProofSummary;
      } | null;
      if (!response.ok || !payload?.ok || !payload.order || !payload.proof) {
        setProofError(payload?.error || "Could not create the proof.");
        setCreatingProof(false);
        return;
      }
      const savedOrder = payload.order;
      setOrders((current) =>
        current.map((order) =>
          order.orderNumber === savedOrder.orderNumber ? savedOrder : order
        )
      );
      setLocations(savedOrder.plates.map((plate) => plate.location ?? ""));
      setPos(savedOrder.plates.map((plate) => plate.po ?? ""));
      setProofs((current) => ({
        ...current,
        [String(savedOrder.orderNumber)]: payload.proof!,
      }));
      setInvoiceUrl("");
      setProofMessage("Proof link ready. Copy it and send it yourself.");
      setCreatingProof(false);
      router.refresh();
    } catch {
      setProofError("Could not create the proof.");
      setCreatingProof(false);
    }
  }

  async function sendInvoice() {
    if (!selected) return;
    setInvoicing(true);
    setInvoiceActionError(null);
    setInvoiceActionMessage(null);
    try {
      const response = await fetch(`/api/admin/orders/${selected.orderNumber}/invoice/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceCc }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        message?: string;
        order?: SavedOrder;
        proof?: ProofSummary | null;
      } | null;
      if (payload?.order) {
        const savedOrder = payload.order;
        setOrders((current) =>
          current.map((order) =>
            order.orderNumber === savedOrder.orderNumber ? savedOrder : order
          )
        );
        setInvoiceCc((savedOrder.invoiceCcEmails ?? []).join(", "));
        if (payload.proof) {
          setProofs((current) => ({
            ...current,
            [String(savedOrder.orderNumber)]: payload.proof!,
          }));
        }
      }
      if (!response.ok || !payload?.ok) {
        setInvoiceActionError(payload?.error || "Could not send the invoice.");
        setInvoicing(false);
        return;
      }
      setInvoiceActionMessage(payload.message || "Tax invoice sent.");
      setInvoicing(false);
      router.refresh();
    } catch {
      setInvoiceActionError("Could not send the invoice.");
      setInvoicing(false);
    }
  }

  async function copyProofLink(token: string) {
    const url = `${window.location.origin}${proofPath(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedProof(true);
    } catch {
      setCopiedProof(false);
    }
  }

  const paymentUrl = selected
    ? stripeDashboardPaymentUrl(selected.stripeLivemode, selected.stripePaymentIntentId)
    : null;
  const selectedProof = selected
    ? proofs[String(selected.orderNumber)] ?? EMPTY_PROOF_SUMMARY
    : EMPTY_PROOF_SUMMARY;
  const proofLink =
    origin && selectedProof.token && selectedProof.state !== "superseded" && selectedProof.state !== "not_sent"
      ? `${origin}${proofPath(selectedProof.token)}`
      : "";
  const platesLocked = proofBlocksPlateEdits(selectedProof);
  const shownPlates = !selected
    ? []
    : platesLocked
      ? selected.plates
      : previewPlates(
          selected.plates,
          locations,
          pos,
          uniformText,
          cleanUniformTextMm(uniformTextMm)
        );
  const poGroups = groupPlatesByPurchaseOrder(shownPlates);
  const poSummary = purchaseOrderSummary(shownPlates);

  return (
    <div
      className="min-h-screen text-paper"
      style={{
        backgroundImage:
          "repeating-linear-gradient(-45deg, #0c0d10 0 14px, #111318 14px 28px)",
      }}
    >
      <header className="border-b border-white/10 bg-[#12151a]">
        <div className="h-1 bg-[#fee100]" />
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <p className="font-heading text-lg font-semibold tracking-tight">TraffLabels</p>
          <div className="flex items-center gap-3">
            <a href="/admin/costs/" className="text-sm text-[#fee100] hover:underline">
              Costs
            </a>
            <a
              href="/admin/account-applications/"
              className="text-sm text-[#fee100] hover:underline"
            >
              Account applications
            </a>
            {signedInEmail ? (
              <p className="hidden text-sm text-white/55 sm:block">{signedInEmail}</p>
            ) : null}
            <form action="/api/admin/logout/" method="post">
              <button
                type="submit"
                className="rounded-full border border-white/25 px-3 py-1 text-sm text-white/90 hover:bg-white/10"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Orders{" "}
            <span className="text-white/55">({visible.length})</span>
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="h-9 rounded-full bg-[#fee100] px-4 text-sm font-medium text-[#12151a] hover:bg-[#ffe866]"
              onClick={() => setImportOpen(true)}
            >
              Add Order
            </button>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <span className="font-mono text-[10px] tracking-[0.16em] uppercase">Status</span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as OrderStatus | "ALL")}
              className="h-9 rounded-full border border-white/15 bg-black/50 px-3 text-sm text-paper"
            >
              <option value="ALL">All statuses</option>
              {ORDER_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          </div>
        </div>

        {storeError ? (
          <p role="alert" className="border border-red-400/40 bg-red-950/50 px-4 py-3 text-sm">
            {storeError}
          </p>
        ) : null}
        {proofNotice ? (
          <p role="status" className="border border-[#fee100]/40 bg-black/50 px-4 py-3 text-sm">
            {proofNotice}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-white/10 bg-black/55 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
              <thead className="text-[11px] tracking-wide text-white/45 uppercase">
                <tr className="border-b border-white/10">
                  <th className="px-4 py-3 font-medium">Order #</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Proof</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-3 py-3 font-medium">Invoice</th>
                  <th className="px-3 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Items</th>
                  <th className="px-3 py-3 font-medium">Total</th>
                  <th className="px-3 py-3 font-medium">Shipping</th>
                  <th className="px-3 py-3 font-medium">Created</th>
                  <th className="px-3 py-3 font-medium">File</th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-4 py-10 text-sm text-white/55">
                      {orders.length === 0
                        ? "No orders yet. A Stripe payment or an order you add appears here as NEW."
                        : "No orders in this status."}
                    </td>
                  </tr>
                ) : (
                  visible.map((order) => {
                    const downloadHold = cutFileDownloadHold(proofs[String(order.orderNumber)]);
                    const poLine = purchaseOrderSummary(order.plates);
                    return (
                        <tr
                        key={order.orderNumber}
                        className="cursor-pointer border-b border-white/10 hover:bg-white/5"
                        onClick={() => openOrder(order)}
                      >
                        <td className="px-4 py-3 font-mono text-paper">{order.orderNumber}</td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
                              STATUS_CLASS[order.status]
                            )}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs text-white/70">
                          {proofColumnLabel(proofs[String(order.orderNumber)])}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide",
                              order.paymentSource === "manual"
                                ? "bg-white/10 text-[#fee100]"
                                : "bg-white/10 text-white/70"
                            )}
                          >
                            {paymentSourceLabel(order.paymentSource)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-xs" onClick={(event) => event.stopPropagation()}>
                          <InvoiceCell order={order} />
                        </td>
                        <td className="px-3 py-3">
                          <span className="block text-paper">
                            {order.customerName || order.customerEmail || "—"}
                          </span>
                          {order.customerName && order.customerEmail ? (
                            <span className="block text-xs text-white/45">{order.customerEmail}</span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 font-mono">
                          {orderItemCount(order.plates)}
                          {poLine ? (
                            <span className="mt-1 block max-w-56 font-sans text-[11px] leading-snug font-normal text-[#fee100]">
                              {poLine}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 font-mono">{formatAud(order.totalCents)}</td>
                        <td className="px-3 py-3">{shippingLabel(order.shippingMethodId)}</td>
                        <td className="px-3 py-3 text-white/75">{formatOrderDate(order.createdAt)}</td>
                        <td className="px-3 py-3">
                          <OrderFileCell order={order} downloadHold={downloadHold} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {importOpen ? (
        <ImportOrderDialog
          onClose={() => setImportOpen(false)}
          onCreated={(order) => {
            setOrders((current) => [order, ...current.filter((item) => item.orderNumber !== order.orderNumber)]);
            setImportOpen(false);
            setFilter("ALL");
            openOrder(order);
          }}
        />
      ) : null}

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 px-4 py-8"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeOrder();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-dialog-title"
            className="w-full max-w-xl rounded-xl border border-white/10 bg-[#0e0e10] p-5 text-paper shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="order-dialog-title" className="font-heading text-lg font-semibold">
                Update order #{selected.orderNumber}
              </h2>
              <button
                type="button"
                className="rounded-md p-1 text-white/60 hover:bg-white/10 hover:text-white"
                onClick={closeOrder}
                aria-label="Close"
              >
                <X className="size-4" />
              </button>
            </div>

            <CustomCutFilePanel
              key={`cut-file-${selected.orderNumber}`}
              order={selected}
              downloadHold={cutFileDownloadHold(selectedProof)}
              platesLocked={platesLocked}
              onOrder={(savedOrder) => {
                setOrders((current) =>
                  current.map((item) =>
                    item.orderNumber === savedOrder.orderNumber ? savedOrder : item
                  )
                );
              }}
            />

            <section className="mt-4">
              <h3 className="text-sm font-semibold">Customer</h3>
              <dl className="mt-2 grid grid-cols-[9rem_1fr] gap-y-1 text-sm">
                <dt className="text-white/45">Name</dt>
                <dd>{selected.customerName || "—"}</dd>
                <dt className="text-white/45">Order date</dt>
                <dd>{formatOrderDate(selected.createdAt)}</dd>
                <dt className="text-white/45">Shipping method</dt>
                <dd>{shippingLabel(selected.shippingMethodId)}</dd>
                <dt className="text-white/45">Payment</dt>
                <dd>{paymentSourceLabel(selected.paymentSource)}</dd>
              </dl>
              <div className="mt-3 flex flex-col gap-1 text-sm">
                {selected.paymentSource === "manual" ? (
                  <span className="text-[#fee100]">Manual CSV import. No Stripe payment.</span>
                ) : paymentUrl ? (
                  <a className="text-[#fee100] underline-offset-2 hover:underline" href={paymentUrl} target="_blank" rel="noreferrer">
                    Stripe payment
                  </a>
                ) : (
                  <span className="text-white/40">Stripe payment link unavailable</span>
                )}
                {selected.stripeReceiptUrl ? (
                  <a
                    className="text-[#fee100] underline-offset-2 hover:underline"
                    href={selected.stripeReceiptUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Receipt link
                  </a>
                ) : null}
              </div>
            </section>

            <section className="mt-4 text-sm leading-relaxed">
              <h3 className="text-sm font-semibold">Shipping</h3>
              <p className="mt-2 whitespace-pre-line">
                {formatPostage({
                  shipping: selected.shipping,
                  customerPhone: selected.customerPhone,
                  customerEmail: selected.customerEmail,
                }) || "No postal address was returned by Stripe."}
              </p>
              <p className="mt-1 text-xs text-white/40">
                {countryLabel(selected.shipping.country) || "Country not set"}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 border-white/15 bg-transparent text-paper hover:bg-white/10"
                onClick={() => copyAddress(selected)}
              >
                <Copy />
                {copied ? "Copied" : "Copy"}
              </Button>
            </section>

            <section className="mt-5 border border-white/10 p-3">
              <h3 className="text-sm font-semibold">Proof</h3>
              <p className="mt-2 text-sm whitespace-pre-wrap">{proofStatusText(selectedProof)}</p>
              {selectedProof.state === "awaiting" && selectedProof.createdAt ? (
                <p className="mt-1 text-xs text-white/45">
                  Link created {formatPerthDateTime(selectedProof.createdAt)}
                </p>
              ) : null}
              {proofLink ? (
                <label className="mt-3 flex flex-col gap-1.5 text-xs text-white/55">
                  Customer link
                  <input
                    readOnly
                    value={proofLink}
                    onFocus={(event) => event.currentTarget.select()}
                    className="h-9 rounded-lg border border-white/15 bg-black px-2 font-mono text-[11px] text-paper"
                  />
                </label>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedProof.token && selectedProof.state !== "not_sent" && selectedProof.state !== "superseded" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-white/15 bg-transparent text-paper hover:bg-white/10"
                    onClick={() => copyProofLink(selectedProof.token!)}
                  >
                    <Copy />
                    {copiedProof ? "Copied" : "Copy link"}
                  </Button>
                ) : null}
              </div>
              {platesLocked ? (
                <p className="mt-3 text-sm text-white/70">{PROOF_PLATE_LOCK_MESSAGE}</p>
              ) : (
                <>
                  <label className="mt-3 flex flex-col gap-1.5 text-sm">
                    Stripe invoice URL
                    <input
                      value={invoiceUrl}
                      onChange={(event) => setInvoiceUrl(event.target.value)}
                      placeholder="https://invoice.stripe.com/…"
                      className="h-10 rounded-lg border border-white/15 bg-black px-3"
                    />
                  </label>
                  <p className="mt-2 text-xs text-white/40">
                    {selectedProof.state === "not_sent" || selectedProof.state === "superseded"
                      ? "Creates a link you can send. Customers are not emailed."
                      : "A new link replaces the current one. The previous link can no longer be approved."}
                  </p>
                  {proofError ? (
                    <p role="alert" className="mt-2 text-sm text-red-300">
                      {proofError}
                    </p>
                  ) : null}
                  {proofMessage ? (
                    <p role="status" className="mt-2 text-sm text-[#3ddc97]">
                      {proofMessage}
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    className="mt-3 bg-[#fee100] text-[#12151a] hover:bg-[#ffe866]"
                    disabled={creatingProof || Boolean(proofNotice)}
                    onClick={createProof}
                  >
                    {creatingProof
                      ? "Creating…"
                      : selectedProof.state === "not_sent" || selectedProof.state === "superseded"
                        ? "Create proof link"
                        : "Create a new proof link"}
                  </Button>
                </>
              )}
            </section>

            <InvoicePanel
              order={selected}
              proof={selectedProof}
              invoiceCc={invoiceCc}
              invoicing={invoicing}
              actionError={invoiceActionError}
              actionMessage={invoiceActionMessage}
              onCcChange={(value) => {
                setInvoiceCc(value);
                setSaved(false);
              }}
              onSend={() => void sendInvoice()}
            />

            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  Items ({orderItemCount(selected.plates)})
                </h3>
                <button
                  type="button"
                  className="rounded-full border border-white/25 px-3 py-1 text-sm text-white/90 hover:bg-white/10"
                  aria-expanded={platesOpen}
                  aria-controls="order-plate-list"
                  onClick={() => setPlatesOpen((open) => !open)}
                >
                  {platesOpen ? "Hide plates" : "Show plates"}
                </button>
              </div>
              <p className="mt-2 text-sm text-white/80">{plateSizeSummary(selected.plates)}</p>
              {poSummary ? <p className="mt-1 text-sm text-[#fee100]">{poSummary}</p> : null}
              {platesLocked ? (
                <p className="mt-3 text-sm text-white/70">{PROOF_PLATE_LOCK_MESSAGE}</p>
              ) : (
                <>
                  <label className="mt-3 flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 accent-[#fee100]"
                      checked={uniformText}
                      onChange={(event) => {
                        setUniformText(event.target.checked);
                        setSaved(false);
                      }}
                    />
                    <span>
                      <span className="block font-medium">Uniform text size</span>
                      <span className="mt-1 block text-xs text-white/50">
                        Leave the size blank to share one text size within each plate size. Enter a
                        size, such as 3.4, to use it on every plate. A legend that still cannot fit
                        is not shrunk.
                      </span>
                    </span>
                  </label>
                  {uniformText ? (
                    <label className="mt-3 flex flex-col gap-1 text-xs text-white/55">
                      Fixed size for every plate (mm)
                      <input
                        value={uniformTextMm}
                        onChange={(event) => {
                          setUniformTextMm(event.target.value);
                          setSaved(false);
                        }}
                        inputMode="decimal"
                        placeholder="Per plate size"
                        className="h-9 w-36 rounded-lg border border-white/15 bg-black px-2 text-sm text-paper"
                      />
                    </label>
                  ) : null}
                  {uniformText && !uniformTextMm.trim() ? (
                    <ul className="mt-2 text-xs text-white/55">
                      {uniformTextGroups(selected.plates).map((group) => (
                        <li key={`${group.widthMm}x${group.heightMm}`}>
                          {group.widthMm} × {group.heightMm} mm text {group.fontSize} mm
                          {group.limitingTexts.length > 0
                            ? `, limited by ${group.limitingTexts.join(", ")}`
                            : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </>
              )}
              {platesOpen ? (
                <PlateGroups
                  plates={shownPlates}
                  groups={poGroups}
                  sourceText={(index) => selected.plates[index]?.text ?? shownPlates[index]?.text ?? ""}
                  fixedMm={platesLocked ? null : uniformText ? cleanUniformTextMm(uniformTextMm) : null}
                  locationAt={(index, plate) =>
                    platesLocked ? (plate.location ?? "") : (locations[index] ?? "")
                  }
                  onLocation={(index, value) => {
                    const next = selected.plates.map((_, plateIndex) =>
                      plateIndex === index ? value : (locations[plateIndex] ?? "")
                    );
                    setLocations(next);
                    setSaved(false);
                  }}
                  poAt={(index, plate) => (platesLocked ? (plate.po ?? "") : (pos[index] ?? ""))}
                  onPo={(index, value) => {
                    const next = selected.plates.map((_, plateIndex) =>
                      plateIndex === index ? value : (pos[plateIndex] ?? "")
                    );
                    setPos(next);
                    setSaved(false);
                  }}
                  editable={!platesLocked}
                />
              ) : null}
              <p className="mt-3 text-right font-mono text-sm text-white/70">
                Plates {formatAud(selected.subtotalCents)} · Shipping {formatAud(selected.shippingCents)} ·{" "}
                <span className="text-paper">{formatAud(selected.totalCents)}</span>
              </p>
            </section>

            <OrderCosts key={selected.orderNumber} orderNumber={selected.orderNumber} totalCents={selected.totalCents} />

            <label className="mt-5 flex flex-col gap-1.5 text-sm">
              Status
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as OrderStatus);
                  setSaved(false);
                }}
                className="h-10 rounded-lg border border-white/15 bg-black px-3"
              >
                {ORDER_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-4 flex flex-col gap-1.5 text-sm">
              Note
              <textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setSaved(false);
                }}
                rows={3}
                className="rounded-lg border border-white/15 bg-black px-3 py-2"
              />
            </label>

            <label className="mt-4 flex flex-col gap-1.5 text-sm">
              Tracking link
              <input
                value={trackingLink}
                onChange={(event) => {
                  setTrackingLink(event.target.value);
                  setSaved(false);
                }}
                placeholder="https://"
                className="h-10 rounded-lg border border-white/15 bg-black px-3"
              />
            </label>

            {saveError ? (
              <p role="alert" className="mt-3 text-sm text-red-300">
                {saveError}
              </p>
            ) : null}
            {saved ? (
              <p role="status" className="mt-3 text-sm text-[#3ddc97]">
                Order updated.
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="border-white/15 bg-transparent text-paper hover:bg-white/10"
                onClick={closeOrder}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-[#fee100] text-[#12151a] hover:bg-[#ffe866]"
                disabled={saving}
                onClick={saveOrder}
              >
                {saving ? "Updating…" : "Update"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
