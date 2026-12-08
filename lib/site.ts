export const siteName = "TraffLabels";
export const brandName = "TraffLabels";
export const productName = "TraffLabels";

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://traffolab.vercel.app");

export const routes = {
  home: "/",
  hub: "/traffolyte-labels-perth/",
  whatIs: "/what-is-traffolyte/",
  switchboard: "/switchboard-labels/",
  equipment: "/equipment-id-labels/",
  valves: "/valve-tags/",
  hvac: "/hvac-mechanical-labels/",
  malaga: "/traffolyte-labels/malaga/",
  wangara: "/traffolyte-labels/wangara/",
  welshpool: "/traffolyte-labels/welshpool/",
  order: "/order/",
  orderDesigner: "/order/?mode=designer",
  orderUpload: "/order/?mode=upload",
  orderCheckout: "/order/?mode=checkout",
  orderSuccess: "/order/success/",
  contact: "/contact/",
} as const;

/**
 * Workshop inbox when CONTACT_TO is unset. Not rendered on the public site.
 * The address itself is an internal fallback, so the domain stays as-is.
 */
export const contactEmail = "info@stikstickers.com";

export type SiteRoute = (typeof routes)[keyof typeof routes];

export const navLinks = [
  { href: routes.hub, label: "Perth labels" },
  { href: routes.whatIs, label: "What is Traffolyte" },
  { href: routes.switchboard, label: "Switchboard" },
] as const;

export const industryLinks = [
  { href: routes.equipment, label: "Equipment ID labels" },
  { href: routes.valves, label: "Valve tags" },
  { href: routes.hvac, label: "HVAC-R labels" },
] as const;

export const suburbs = [
  {
    slug: "malaga",
    name: "Malaga",
    href: routes.malaga,
    blurb: "Light-industrial workshops, warehouses, and electrical contractors.",
  },
  {
    slug: "wangara",
    name: "Wangara",
    href: routes.wangara,
    blurb: "Northern industrial estates that need a same-week WA turnaround.",
  },
  {
    slug: "welshpool",
    name: "Welshpool",
    href: routes.welshpool,
    blurb: "Welshpool–Kewdale logistics corridor and metro plant rooms.",
  },
] as const;

export const sitemapPaths = [
  routes.home,
  routes.hub,
  routes.whatIs,
  routes.switchboard,
  routes.equipment,
  routes.valves,
  routes.hvac,
  routes.malaga,
  routes.wangara,
  routes.welshpool,
  routes.order,
  routes.contact,
] as const;

export function absoluteUrl(path: string) {
  return new URL(path, `${siteUrl}/`).toString();
}
