import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sitemap from "../app/sitemap";
import { aiTxt, llmsTxt } from "./llms-txt";
import { orderMode } from "./order-mode";
import {
  contactDescription,
  contactTitle,
  equipmentDescription,
  equipmentTitle,
  homeDescription,
  homeTitle,
  hubDescription,
  hubTitle,
  hvacDescription,
  hvacTitle,
  layoutDescription,
  META_DESCRIPTION_LIMIT,
  orderDescription,
  orderTitle,
  privatePageMeta,
  suburbMetaDescriptions,
  suburbTitle,
  switchboardDescription,
  switchboardTitle,
  valveDescription,
  valveTitle,
  whatIsDescription,
  whatIsTitle,
} from "./seo-copy";
import { sitemapPaths } from "./site";
import {
  faqPageNode,
  localBusinessNode,
  organizationNode,
  serializeJsonLd,
  serviceNode,
} from "./structured-data";

const root = fileURLToPath(new URL("..", import.meta.url));

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(join(root, dir))) {
    const rel = `${dir}/${entry}`;
    if (statSync(join(root, rel)).isDirectory()) out.push(...walk(rel));
    else if (/\.(tsx|ts)$/.test(entry)) out.push(rel);
  }
  return out;
}

const visibleSources = [
  "app/page.tsx",
  "app/contact/page.tsx",
  "app/not-found.tsx",
  "app/order/page.tsx",
  "app/switchboard-labels/page.tsx",
  "app/what-is-traffolyte/page.tsx",
  "app/traffolyte-labels-perth/page.tsx",
  "app/traffolyte-labels/malaga/page.tsx",
  "app/traffolyte-labels/wangara/page.tsx",
  "app/traffolyte-labels/welshpool/page.tsx",
  "components/suburb-page.tsx",
  "components/home-hero.tsx",
  "components/site-footer.tsx",
  "components/order/order-intro.tsx",
  "components/order/order-entry.tsx",
  "lib/seo-copy.ts",
  "lib/llms-txt.ts",
  "lib/structured-data.ts",
  "lib/engraving.ts",
  "app/opengraph-image.tsx",
  "app/equipment-id-labels/page.tsx",
  "app/valve-tags/page.tsx",
  "app/hvac-mechanical-labels/page.tsx",
  "components/topic-page.tsx",
  "components/use-cases.tsx",
  "components/engraving-scrub.tsx",
  "components/site-header.tsx",
];

for (const file of visibleSources) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  assert.doesNotMatch(source, /TraffoLab/, `${file} still says TraffoLab`);
  assert.doesNotMatch(source, /Stik Stickers|stikstickers/i, `${file} still names the old brand`);
}

for (const file of [...walk("app"), ...walk("components")]) {
  const source = readFileSync(join(root, file), "utf8");
  assert.doesNotMatch(source, /TraffoLab/, `${file} still says TraffoLab`);
  assert.doesNotMatch(source, /Stik Stickers|stikstickers/i, `${file} still names the old brand`);
}

for (const file of [
  "app/equipment-id-labels/page.tsx",
  "app/valve-tags/page.tsx",
  "app/hvac-mechanical-labels/page.tsx",
  "components/home-hero.tsx",
  "components/topic-page.tsx",
]) {
  const source = readFileSync(join(root, file), "utf8");
  assert.doesNotMatch(source, /screw/i, `${file} mentions screw fixing`);
}

{
  const descriptions = Object.values(suburbMetaDescriptions);
  assert.equal(new Set(descriptions).size, descriptions.length);
  for (const description of descriptions) {
    assert.ok(
      description.length <= META_DESCRIPTION_LIMIT,
      `${description.length} chars: ${description}`,
    );
    assert.match(description, /TraffLabels/);
    assert.doesNotMatch(description, /TraffoLab/);
  }
}

{
  const organization = organizationNode();
  assert.equal(organization["@type"], "Organization");
  assert.equal(organization.name, "TraffLabels");
  const serialized = serializeJsonLd(organization);
  assert.doesNotMatch(
    serialized,
    /telephone|streetAddress|postalCode|openingHours|aggregateRating|reviewCount|ratingValue/i,
  );
  assert.match(serialized, /Perth/);
  assert.match(serialized, /Western Australia/);
  assert.match(serialized, /manufactured in Australia/);
  assert.doesNotMatch(serialized, /LocalBusiness/);
  assert.doesNotMatch(serialized, /Stik Stickers|stikstickers/i);
}

{
  const local = localBusinessNode();
  assert.equal(local["@type"], "LocalBusiness");
  assert.equal(local.name, "TraffLabels");
  assert.equal(local.email, "sales@trafflabels.com.au");
  const serialized = serializeJsonLd(local);
  assert.match(serialized, /Perth/);
  assert.match(serialized, /Western Australia/);
  assert.doesNotMatch(
    serialized,
    /streetAddress|postalCode|telephone|openingHours|aggregateRating/i,
  );
  assert.equal(JSON.parse(serialized)["@context"], "https://schema.org");
}

{
  const faq = faqPageNode({
    path: "/switchboard-labels/",
    items: [{ question: "Where is the work done?", answer: "In Perth, Western Australia." }],
  });
  assert.equal(faq["@type"], "FAQPage");
  const serialized = serializeJsonLd(faq);
  const parsed = JSON.parse(serialized) as {
    mainEntity: { name: string; acceptedAnswer: { text: string } }[];
  };
  assert.equal(parsed.mainEntity[0].name, "Where is the work done?");
  assert.equal(parsed.mainEntity[0].acceptedAnswer.text, "In Perth, Western Australia.");
}

{
  const titles = [
    homeTitle,
    hubTitle,
    whatIsTitle,
    switchboardTitle,
    equipmentTitle,
    valveTitle,
    hvacTitle,
    orderTitle,
    contactTitle,
    suburbTitle("Malaga"),
    suburbTitle("Wangara"),
    suburbTitle("Welshpool"),
    ...Object.values(privatePageMeta).map((page) => page.title),
  ];
  assert.equal(new Set(titles).size, titles.length);
  const descriptions = [
    layoutDescription,
    homeDescription,
    hubDescription,
    whatIsDescription,
    switchboardDescription,
    equipmentDescription,
    valveDescription,
    hvacDescription,
    orderDescription,
    contactDescription,
    ...Object.values(suburbMetaDescriptions),
    ...Object.values(privatePageMeta).map((page) => page.description),
  ];
  assert.equal(new Set(descriptions).size, descriptions.length);
  for (const description of [homeDescription, equipmentDescription, valveDescription, hvacDescription]) {
    assert.ok(description.length <= META_DESCRIPTION_LIMIT, description);
    assert.doesNotMatch(description, /Stik Stickers|stikstickers/i);
  }
  assert.match(homeDescription, /engraved labels Perth/i);
  assert.match(equipmentDescription, /engraved labels Perth/i);
}

{
  const service = serviceNode({
    name: "Traffolyte labels in Malaga",
    description: suburbMetaDescriptions.malaga,
    path: "/traffolyte-labels/malaga/",
    areaName: "Malaga",
  });
  assert.equal(service["@type"], "Service");
  assert.match(serializeJsonLd(service), /TraffLabels/);
}

{
  const llms = llmsTxt();
  const ai = aiTxt();
  assert.match(llms, /Canonical site: https:\/\/www\.trafflabels\.com\.au\//);
  assert.match(ai, /Canonical site: https:\/\/www\.trafflabels\.com\.au\//);
  assert.match(ai, /https:\/\/www\.trafflabels\.com\.au\/llms\.txt/);
  assert.doesNotMatch(`${llms}\n${ai}`, /TraffoLab|Stik Stickers|stikstickers/i);
  for (const path of sitemapPaths) {
    assert.match(llms, new RegExp(path.replaceAll("/", "\\/")));
  }
}

{
  const entries = sitemap();
  assert.equal(entries.length, sitemapPaths.length);
  for (const entry of entries) {
    assert.ok(entry.lastModified instanceof Date, entry.url);
    assert.match(entry.url, /^https?:\/\//);
  }
}

assert.equal(orderMode(undefined), "chooser");
assert.equal(orderMode("designer"), "designer");
assert.equal(orderMode("nope"), "chooser");
