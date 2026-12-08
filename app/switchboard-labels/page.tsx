import type { Metadata } from "next";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CtaBand } from "@/components/cta-band";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { PageHero } from "@/components/page-hero";
import { RelatedLinks } from "@/components/related-links";
import { Section, SectionHeading } from "@/components/section";
import { JsonLd } from "@/components/json-ld";
import {
  switchboardDescription,
  switchboardTitle,
  withPageMeta,
} from "@/lib/seo-copy";
import { routes } from "@/lib/site";
import { breadcrumbNode, faqPageNode, serviceNode } from "@/lib/structured-data";

const faqs: FaqItem[] = [
  {
    question: "Can I order one replacement legend?",
    answer:
      "Yes. No minimum order — a single burnt or missing ID is a normal job.",
  },
  {
    question: "Do you certify boards to AS/NZS 3000?",
    answer:
      "No. TraffLabels engraves identification labels that electricians use so AS/NZS 3000 boards stay clearly marked. Certification of the installation sits with the licensed electrician.",
  },
  {
    question: "Where is the work done?",
    answer:
      "In Perth, Western Australia. Jobs are laser-engraved locally in Perth. See the Perth Traffolyte hub for production and shipping.",
    links: [{ href: routes.hub, phrase: "Perth Traffolyte hub" }],
  },
];

export const metadata: Metadata = withPageMeta(routes.switchboard, {
  title: switchboardTitle,
  description: switchboardDescription,
});

export default function SwitchboardLabelsPage() {
  return (
    <>
      <JsonLd
        data={[
          serviceNode({
            name: "Switchboard labels for Perth trades",
            description: switchboardDescription,
            path: routes.switchboard,
            areaName: "Perth",
          }),
          faqPageNode({
            path: routes.switchboard,
            items: faqs.map(({ question, answer }) => ({ question, answer })),
          }),
          breadcrumbNode([
            { name: "Home", path: routes.home },
            { name: "Switchboard labels", path: routes.switchboard },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Electrical"
        title="Switchboard labels for Perth trades"
        lede="Engraved circuit IDs, main-switch plates, and isolator legends for Perth electricians and switchboard builders. Order a single replacement or a full schedule. Traffolyte stays readable on a warm board where vinyl lifts."
        crumbs={[{ label: "Switchboard labels" }]}
      />

      <Section>
        <SectionHeading
          eyebrow="What to specify"
          title="Singles or a whole schedule"
        >
          Design a single legend online, or upload a CSV schedule. We nest the
          job as SVG for LightBurn and engrave in WA.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Circuit IDs</CardTitle>
              <CardDescription>
                Numbered or named ways that match the schedule the electrician
                hangs in the door.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Main switch &amp; isolators</CardTitle>
              <CardDescription>
                High-contrast legends for main switches, PV isolators, and
                mechanical services isolators.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>AS/NZS 3000 boards</CardTitle>
              <CardDescription>
                Labels support the clear identification electricians use on
                AS/NZS 3000 switchboards. We do not claim the labels themselves
                are AS/NZS certified.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Section>

      <Section className="pt-0">
        <SectionHeading eyebrow="FAQ" title="Ordering a board set" />
        <FaqList items={faqs} />
      </Section>

      <Section className="pt-0">
        <SectionHeading
          eyebrow="Related"
          title="Material, suburbs, and the hub"
        />
        <RelatedLinks
          links={[
            {
              href: routes.hub,
              title: "Traffolyte labels Perth",
              description: "Hub for trade orders, turnaround, and WA production.",
            },
            {
              href: routes.whatIs,
              title: "What is Traffolyte?",
              description: "Why engraving laminate is specified instead of vinyl.",
            },
            {
              href: routes.malaga,
              title: "Malaga",
              description: "Northern light-industrial delivery.",
            },
            {
              href: routes.wangara,
              title: "Wangara",
              description: "Industrial-estate turnaround.",
            },
            {
              href: routes.welshpool,
              title: "Welshpool",
              description: "Welshpool–Kewdale corridor.",
            },
            {
              href: routes.equipment,
              title: "Equipment ID labels",
              description: "AHU, FCU, condenser, and fan plates.",
            },
            {
              href: routes.valves,
              title: "Valve tags",
              description: "Engraved tags for mechanical services valves.",
            },
            {
              href: routes.hvac,
              title: "HVAC-R labels",
              description: "Labels for HVAC-R and mechanical services jobs.",
            },
          ]}
        />
      </Section>

      <CtaBand
        title="Specify a switchboard job"
        body="Use the TraffLabels designer for a single legend, or upload a CSV of colour, width, height, text, and qty."
        primary={{ href: routes.orderDesigner, label: "Open the designer" }}
        secondary={{ href: routes.orderUpload, label: "Upload a list" }}
      />
    </>
  );
}
