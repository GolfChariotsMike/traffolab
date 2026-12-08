import type { Metadata } from "next";
import { absoluteUrl, productName, siteName } from "@/lib/site";

/** Suburb meta descriptions. Visible page ledes stay longer; these are the trimmed snippets. */
export const suburbMetaDescriptions = {
  malaga:
    "Engraved Traffolyte labels for Malaga workshops, warehouses, and electrical contractors. TraffLabels makes them in WA — order online.",
  wangara:
    "TraffLabels engraves Traffolyte labels in Perth for Wangara factories, wholesalers, and electrical contractors. Same-week WA target.",
  welshpool:
    "TraffLabels engraves Traffolyte labels in Perth for Welshpool and Kewdale switchrooms, warehouses, and logistics sites. Order online.",
} as const;

export const META_DESCRIPTION_LIMIT = 155;

export const layoutDescription =
  "Traffolyte (engraving laminate) labels for Perth trades and businesses. Design online and get them engraved in Western Australia.";

export const homeTitle = `${siteName} | Traffolyte Labels for Perth Trades & Custom Work`;
export const homeDescription =
  "Engraved labels Perth trades use on switchboards and plant. Upload a schedule or design a plate. TraffLabels engraves Traffolyte locally.";

export const hubTitle =
  "Traffolyte Labels Perth | Design Online, Engraved in WA | TraffLabels";
export const hubDescription =
  "Order custom Traffolyte labels in Perth — switchboard, circuit ID, and industrial tags. Design online, engraved in WA, Australia-wide shipping. Same-week turnaround target.";

export const whatIsTitle =
  "What is Traffolyte? Engraving Laminate Explained | TraffLabels";
export const whatIsDescription =
  "Traffolyte is multi-layer engraving laminate. The laser removes the top colour so text is the core — used for switchboard, circuit ID, and industrial tags in Perth.";

export const switchboardTitle =
  "Switchboard Labels Perth | Engraved Circuit IDs | TraffLabels";
export const switchboardDescription =
  "Engraved Traffolyte switchboard labels for Perth trades — circuit IDs, main switches, and isolators. Order a single legend in the TraffLabels designer, or upload a CSV schedule.";

export const equipmentTitle =
  "Equipment ID Labels Perth | AHU, FCU and Fans | TraffLabels";
export const equipmentDescription =
  "Engraved labels Perth mechanical contractors use on AHUs, FCUs, condensers, and fans. TraffLabels engraves them locally with 3M adhesive backing.";

export const valveTitle =
  "Valve Tags Perth | Engraved Traffolyte Labels | TraffLabels";
export const valveDescription =
  "Engraved Traffolyte valve tags for Perth plant rooms and mechanical services. Send a spreadsheet and approve an online proof before plates are made.";

export const hvacTitle =
  "HVAC-R Labels Perth | Mechanical Services | TraffLabels";
export const hvacDescription =
  "Traffolyte labels for Perth HVAC-R and mechanical services, from plant IDs to valve tags. Engraved locally in Perth with 3M adhesive backing.";

export const orderTitle = `Order Traffolyte labels | ${productName}`;
export const orderDescription =
  "Design a Traffolyte plate in the browser, or upload a CSV of many legends. Export SVG for LightBurn or add the job to a TraffLabels order draft.";

export const contactTitle = "Contact TraffLabels | Traffolyte Labels Perth";
export const contactDescription =
  "Send TraffLabels a job by email. Attach a CSV, spreadsheet, PDF, or photo, or type the legend.";

export function suburbTitle(name: string) {
  return `Traffolyte Labels ${name} | Order Online | TraffLabels`;
}

export const privatePageMeta = {
  success: {
    title: `Payment received | ${productName}`,
    description: "Thanks for your TraffLabels order.",
  },
  proof: {
    title: `Proof | ${productName}`,
    description: "Check and approve a TraffLabels engraving proof.",
  },
  review: {
    title: `Review · Order #1005 | ${productName}`,
    description: "Internal preview of the proposed TraffLabels #1005 proof layout.",
  },
  account: {
    title: `Trade Account Application | ${productName}`,
    description:
      "Apply for a TraffLabels trade account. TraffLabels is a business of Golf Chariots (Aust) Pty Ltd.",
  },
  adminOrders: {
    title: "Orders | TraffLabels",
    description: "TraffLabels workshop board for orders, proofs, and cut files.",
  },
  adminCosts: {
    title: "Costs | TraffLabels",
    description: "TraffLabels workshop record of production costs.",
  },
  adminApplications: {
    title: "Account applications | TraffLabels",
    description: "TraffLabels workshop board for trade account applications.",
  },
  notFound: {
    title: "Page not found | TraffLabels",
    description:
      "That address is not a TraffLabels page. Go back to Traffolyte labels for Perth.",
  },
} as const;

const noIndex = { index: false, follow: false } as const;

export function withPageMeta(
  path: string,
  meta: {
    title: string;
    description: string;
    index?: boolean;
  },
): Metadata {
  const url = absoluteUrl(path);
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: url },
    openGraph: {
      url,
      title: meta.title,
      description: meta.description,
    },
    ...(meta.index === false ? { robots: noIndex } : {}),
  };
}
