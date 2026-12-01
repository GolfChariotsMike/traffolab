"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BackingChoice } from "@/components/backing-choice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ORDER_STORAGE_KEY,
  UNIFORM_TEXT_MM_STORAGE_KEY,
  UNIFORM_TEXT_STORAGE_KEY,
  colourPairOf,
  designSummary,
  readStoredOrderLines,
  uniformTextGroups,
  withLineAdhesive,
  type OrderLine,
} from "@/lib/label-design";
import {
  PLATE_RATE_TABLE,
  SHIPPING_METHODS,
  SHIPPING_STORAGE_KEY,
  formatAreaMm2,
  formatAud,
  formatPerMm2,
  parseShippingMethod,
  priceForPlate,
  quoteOrder,
  type ShippingMethodId,
} from "@/lib/pricing";
import {
  readCheckoutEmail,
  writeCheckoutEmail,
} from "@/lib/order-draft";
import { routes } from "@/lib/site";
import { cn } from "@/lib/utils";

function readStoredShipping(): ShippingMethodId {
  if (typeof window === "undefined") return "standard";
  try {
    return parseShippingMethod(localStorage.getItem(SHIPPING_STORAGE_KEY));
  } catch {
    return "standard";
  }
}

function readStoredCheckoutEmail(): string {
  if (typeof window === "undefined") return "";
  try {
    return readCheckoutEmail(localStorage);
  } catch {
    return "";
  }
}

function plateFields(lines: OrderLine[]) {
  return lines.map((line) => ({
    widthMm: line.design.widthMm,
    heightMm: line.design.heightMm,
    qty: line.qty,
  }));
}

export function OrderSummary() {
  const searchParams = useSearchParams();
  const cancelled = searchParams.get("cancelled") === "1";

  const [lines, setLines] = useState<OrderLine[]>(readStoredOrderLines);
  const [shipping, setShipping] = useState<ShippingMethodId>(readStoredShipping);
  const [email, setEmail] = useState(readStoredCheckoutEmail);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [uniformText, setUniformText] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(UNIFORM_TEXT_STORAGE_KEY) === "1";
  });
  const [uniformTextMm, setUniformTextMm] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(UNIFORM_TEXT_MM_STORAGE_KEY) ?? "";
  });
  const quote = quoteOrder(plateFields(lines), shipping);
  const adhesiveCount = lines.filter((line) => line.design.adhesive3m).length;
  const backingValue =
    lines.length === 0
      ? true
      : adhesiveCount === lines.length
        ? true
        : adhesiveCount === 0
          ? false
          : "mixed";
  const backingDescription =
    backingValue === "mixed"
      ? `${adhesiveCount} of ${lines.length} plates include 3M adhesive backing. The rest are plain. Choose one option to set every plate, or change a single plate below.`
      : backingValue
        ? "Every plate in this order includes 3M adhesive backing. Switch the whole order to plain plates here, or change one plate in the list."
        : "Every plate in this order is plain. Switch the whole order back to 3M adhesive backing here, or change one plate in the list.";

  const persistLines = (next: OrderLine[]) => {
    setLines(next);
    localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(next));
  };

  const selectShipping = (id: ShippingMethodId) => {
    setShipping(id);
    localStorage.setItem(SHIPPING_STORAGE_KEY, id);
  };

  async function startCheckout() {
    setPayError(null);
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setPayError("Enter a valid email so Stripe can send the receipt.");
      return;
    }
    if (lines.length === 0) {
      setPayError("Add at least one plate before checkout.");
      return;
    }

    setPaying(true);
    try {
      localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(lines));
      localStorage.setItem(SHIPPING_STORAGE_KEY, shipping);
      writeCheckoutEmail(localStorage, trimmed);
    } catch {
      // Private mode can reject storage. Checkout can still start; the
      // in-memory draft is what we send, and a same-origin return can
      // only restore what the browser kept.
    }

    try {
      const response = await fetch("/api/checkout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerEmail: trimmed,
          shippingMethodId: shipping,
          returnOrigin: window.location.origin,
          uniformTextSize: uniformText,
          uniformTextMm: uniformText ? uniformTextMm : null,
          lines: lines.map((line) => ({
            widthMm: line.design.widthMm,
            heightMm: line.design.heightMm,
            qty: line.qty,
            designSummary: designSummary(line.design),
            colourPair: line.design.colourPair,
            adhesive3m: line.design.adhesive3m,
            objects: line.design.objects,
          })),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        url?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.ok || !payload.url) {
        setPayError(
          payload?.error ||
            (response.status === 503
              ? "Checkout unavailable. Card payment is not configured yet."
              : "Could not start checkout. Try again shortly.")
        );
        setPaying(false);
        return;
      }

      window.location.assign(payload.url);
    } catch {
      setPayError("Could not start checkout. Try again shortly.");
      setPaying(false);
    }
  }

  return (
    <section className="trafflabels-designer font-industrial">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 md:py-10">
        {cancelled ? (
          <p
            role="status"
            className="border border-white/15 bg-charcoal/60 px-4 py-3 text-sm text-paper/80"
          >
            {lines.length > 0
              ? "Checkout was cancelled. Your draft is still here — adjust shipping or try Pay now again."
              : "Checkout was cancelled. This browser has no saved plates — design a plate or upload a list, then pay again."}
          </p>
        ) : null}

        {lines.length === 0 ? (
          <div className="border border-white/10 bg-charcoal/50 px-5 py-6">
            <h2 className="font-heading text-xl font-semibold text-paper">
              No plates in this draft
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-paper/65">
              Design a plate or upload a list. Australia-wide shipping is{" "}
              {SHIPPING_METHODS.map(
                (method) => `${method.label} ${formatAud(method.aud * 100)}`
              ).join(" or ")}
              , added once there is at least one line.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild className="bg-laser text-charcoal hover:bg-laser/90">
                <Link href={routes.orderDesigner}>Design online</Link>
              </Button>
              <Button asChild variant="outline" className="border-white/15">
                <Link href={routes.orderUpload}>Upload a list</Link>
              </Button>
            </div>
          </div>
        ) : (
          <>
            <BackingChoice
              name="order-backing"
              value={backingValue}
              description={backingDescription}
              onChange={(adhesive3m) =>
                persistLines(lines.map((line) => withLineAdhesive(line, adhesive3m)))
              }
            />

            <ul className="flex flex-col gap-3">
              {lines.map((line, index) => {
                const colours = colourPairOf(line.design);
                const lineQuote = priceForPlate(
                  line.design.widthMm,
                  line.design.heightMm,
                  line.qty
                );
                return (
                  <li
                    key={line.id}
                    className="border border-white/10 bg-charcoal/50 px-4 py-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] tracking-[0.16em] text-laser uppercase">
                          Plate {index + 1}
                        </p>
                        <p className="mt-1 font-heading text-lg font-semibold text-paper">
                          {line.design.objects[0]?.text.split("\n")[0] || "Untitled"}
                        </p>
                        <p className="mt-1 text-sm text-paper/55">
                          {designSummary(line.design)} · {formatAreaMm2(lineQuote.areaMm2)} mm²
                        </p>
                      </div>
                      <span
                        aria-hidden
                        className="size-10 shrink-0 border border-black/30"
                        style={{ backgroundColor: colours.face }}
                      />
                    </div>
                    <div className="mt-4">
                      <BackingChoice
                        name={`plate-backing-${line.id}`}
                        legend="This plate"
                        density="compact"
                        value={line.design.adhesive3m}
                        onChange={(adhesive3m) =>
                          persistLines(
                            lines.map((item) =>
                              item.id === line.id ? withLineAdhesive(item, adhesive3m) : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`summary-qty-${line.id}`} className="text-[11px] text-paper/65">
                          Qty
                        </Label>
                        <Input
                          id={`summary-qty-${line.id}`}
                          type="number"
                          min={1}
                          max={999}
                          value={line.qty}
                          onChange={(event) =>
                            persistLines(
                              lines.map((item) =>
                                item.id === line.id
                                  ? {
                                      ...item,
                                      qty: Math.min(
                                        999,
                                        Math.max(1, Math.round(Number(event.target.value) || 1))
                                      ),
                                    }
                                  : item
                              )
                            )
                          }
                          className="h-8 w-20 bg-charcoal font-mono"
                        />
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-lg text-paper">
                          {formatAud(lineQuote.lineCents)}
                        </p>
                        <p className="text-[11px] text-paper/45">
                          {formatAud(lineQuote.unitCents)} each
                          {lineQuote.minimumApplied ? " · minimum" : ""}
                        </p>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="mt-1"
                          onClick={() =>
                            persistLines(lines.filter((item) => item.id !== line.id))
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[#fee100]"
                checked={uniformText}
                onChange={(event) => {
                  const next = event.target.checked;
                  setUniformText(next);
                  try {
                    window.localStorage.setItem(UNIFORM_TEXT_STORAGE_KEY, next ? "1" : "0");
                  } catch {
                    // Pay now still sends the checkbox state.
                  }
                }}
              />
              <span>
                <span className="block text-paper">Uniform text size per plate size</span>
                <span className="mt-1 block text-xs text-paper/55">
                  Plates of the same dimensions share one text size. Enter a size to use it on
                  every plate. A legend that cannot fit is not shrunk. The proof and the cut
                  file use that size.
                </span>
                {uniformText ? (
                  <input
                    value={uniformTextMm}
                    onChange={(event) => {
                      const next = event.target.value;
                      setUniformTextMm(next);
                      try {
                        window.localStorage.setItem(UNIFORM_TEXT_MM_STORAGE_KEY, next);
                      } catch {
                        // Pay now still sends the field.
                      }
                    }}
                    inputMode="decimal"
                    placeholder="Fixed mm, or blank"
                    className="mt-2 h-8 w-40 bg-charcoal px-2 text-xs"
                  />
                ) : null}
                {uniformText && !uniformTextMm.trim() ? (
                  <span className="mt-1 block text-xs text-paper/70">
                    {uniformTextGroups(
                      lines.map((line) => ({
                        widthMm: line.design.widthMm,
                        heightMm: line.design.heightMm,
                        text: line.design.objects.map((object) => object.text).join("\n"),
                      }))
                    )
                      .map(
                        (group) =>
                          `${group.widthMm} × ${group.heightMm} mm at ${group.fontSize} mm`
                      )
                      .join(" · ")}
                  </span>
                ) : null}
              </span>
            </label>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 font-mono text-[10px] tracking-[0.18em] text-paper/50 uppercase">
                Shipping
              </legend>
              {SHIPPING_METHODS.map((method) => {
                const selected = shipping === method.id;
                return (
                  <label
                    key={method.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 border px-4 py-3",
                      selected
                        ? "border-laser bg-laser/15"
                        : "border-white/10 bg-charcoal/60 hover:border-white/25"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        value={method.id}
                        checked={selected}
                        onChange={() => selectShipping(method.id)}
                        className="size-4 accent-[#fee100]"
                      />
                      <span>
                        <span className="block text-sm text-paper">{method.label}</span>
                        <span className="block text-[11px] text-paper/50">{method.region}</span>
                      </span>
                    </span>
                    <span className="font-mono text-sm text-paper">
                      {formatAud(method.aud * 100)}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="border border-white/10 bg-charcoal/40 px-4 py-4">
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-paper/60">Subtotal</dt>
                  <dd className="font-mono text-paper">{formatAud(quote.subtotalCents)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-paper/60">Shipping</dt>
                  <dd className="font-mono text-paper">{formatAud(quote.shippingCents)}</dd>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-white/10 pt-3">
                  <dt className="font-mono text-[10px] tracking-[0.18em] text-paper/50 uppercase">
                    Order total
                  </dt>
                  <dd
                    className="font-heading text-3xl font-semibold text-laser"
                    aria-live="polite"
                  >
                    {formatAud(quote.totalCents)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-col gap-2">
                <Label htmlFor="checkout-email" className="text-[11px] text-paper/65">
                  Email for receipt
                </Label>
                <Input
                  id="checkout-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => {
                    const next = event.target.value;
                    setEmail(next);
                    try {
                      writeCheckoutEmail(localStorage, next);
                    } catch {
                      // Ignore storage failures; Pay now writes again before redirect.
                    }
                  }}
                  disabled={paying}
                  placeholder="you@company.com.au"
                  className="h-10 bg-charcoal"
                />
              </div>

              <p className="mt-4 text-sm leading-relaxed text-paper/65">
                Pay with card via Stripe Checkout. Stripe will ask for the
                delivery address and phone. The server recalculates plate and
                shipping totals in AUD before opening the payment page.
              </p>

              <Button
                type="button"
                className="mt-4 w-full bg-laser text-charcoal hover:bg-laser/90 disabled:opacity-60"
                disabled={paying}
                onClick={startCheckout}
              >
                {paying ? "Starting checkout…" : "Pay now"}
              </Button>

              {payError ? (
                <p role="alert" className="mt-3 text-sm text-red-300">
                  {payError}
                </p>
              ) : null}
            </div>

            <div className="text-[11px] leading-relaxed text-paper/45">
              <p>Plate price is width × height.</p>
              <ul className="mt-2 flex flex-col gap-1">
                {PLATE_RATE_TABLE.map((tier) => (
                  <li key={tier.id}>
                    {tier.label}: {formatPerMm2(tier.ratePerMm2Aud)}
                    {tier.minimumAud != null
                      ? ` · minimum ${formatAud(Math.round(tier.minimumAud * 100))}`
                      : ""}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" className="border-white/15">
                <Link href={routes.orderDesigner}>Edit in designer</Link>
              </Button>
              <Button asChild variant="outline" className="border-white/15">
                <Link href={routes.orderUpload}>Edit list</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
