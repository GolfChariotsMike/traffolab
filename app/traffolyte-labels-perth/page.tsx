import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CtaBand } from "@/components/cta-band";
import { PageHero } from "@/components/page-hero";
import { RelatedLinks } from "@/components/related-links";
import { Section, SectionHeading } from "@/components/section";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { JsonLd } from "@/components/json-ld";
import { hubDescription, hubTitle, withPageMeta } from "@/lib/seo-copy";
import { routes } from "@/lib/site";
import { breadcrumbNode, faqPageNode, serviceNode } from "@/lib/structured-data";

const faqs: FaqItem[] = [
  {
    question: "Where are TraffLabels labels made?",
    answer:
      "In Perth, Western Australia. Jobs are nested and laser-engraved locally in Perth, then posted across WA and Australia.",
  },
  {
    question: "How fast can I get labels?",
    answer:
      "Same-week turnaround is the target for standard legends once the job is in the nest. Complex schedules or unusual colours can take longer.",
  },
  {
    question: "Is there a minimum order?",
    answer:
      "No minimum order. Order a single isolator legend or a full switchboard schedule.",
  },
  {
    question: "Are these vinyl stickers?",
    answer:
      "No. Traffolyte is engraving laminate — two-colour sheet the laser cuts through. It is not printed vinyl.",
  },
];

export const metadata: Metadata = withPageMeta(routes.hub, {
  title: hubTitle,
  description: hubDescription,
});

export default function PerthHubPage() {
  return (
    <>
      <JsonLd
        data={[
          serviceNode({
            name: "Traffolyte labels in Perth — ordered online, engraved in WA",
            description: hubDescription,
            path: routes.hub,
            areaName: "Perth",
          }),
          faqPageNode({
            path: routes.hub,
            items: faqs.map(({ question, answer }) => ({ question, answer })),
          }),
          breadcrumbNode([
            { name: "Home", path: routes.home },
            { name: "Traffolyte labels Perth", path: routes.hub },
          ]),
        ]}
      />
      <PageHero
        eyebrow="Perth · Western Australia"
        title="Traffolyte labels in Perth — ordered online, engraved in WA"
        lede="Need permanent engraved labels that won’t peel off a hot switchboard? TraffLabels makes Traffolyte (engraving laminate) labels for Perth trades and businesses — circuit IDs, main switches, isolators, plant tags, and custom legends. Design online, we nest the job for the laser, and ship across WA and Australia."
        crumbs={[{ label: "Traffolyte labels Perth" }]}
      />

      <Section>
        <SectionHeading
          eyebrow="Why Traffolyte"
          title="Stickers fade. The text is the material."
        >
          Traffolyte is two-colour engraving laminate. The laser removes the top
          layer so the lettering is the core — not ink sitting on vinyl.
        </SectionHeading>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Won’t peel on a hot board</CardTitle>
              <CardDescription>
                Engraved laminate stays put on switchboards and plant that cook
                vinyl and paper labels off.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Two-colour, through the sheet</CardTitle>
              <CardDescription>
                Face colour over a contrasting core. Common pairs: black/white,
                red/white, yellow/black.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Not vinyl</CardTitle>
              <CardDescription>
                This is engraving laminate, not a printed sticker. If you need
                vinyl, that is a different product.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </Section>

      <Section className="pt-0">
        <SectionHeading
          eyebrow="Who orders"
          title="Trades and plants along the industrial belt"
        >
          Electricians, switchboard builders, solar, maintenance, and factories
          — especially the Malaga, Wangara, Welshpool, and Kewdale belt.
        </SectionHeading>
        <RelatedLinks
          links={[
            {
              href: routes.switchboard,
              title: "Switchboard labels",
              description:
                "Circuit IDs, main switches, and isolator legends — singles or a full schedule.",
            },
            {
              href: routes.whatIs,
              title: "What is Traffolyte?",
              description:
                "Multi-layer engraving laminate explained: uses, colours, and why it beats stickers.",
            },
            {
              href: routes.malaga,
              title: "Malaga",
              description:
                "Light-industrial hub — workshops, warehouses, and electrical contractors.",
            },
            {
              href: routes.wangara,
              title: "Wangara",
              description:
                "Northern industrial estates with a same-week WA production target.",
            },
            {
              href: routes.welshpool,
              title: "Welshpool",
              description:
                "Welshpool–Kewdale logistics corridor and metro plant rooms.",
            },
            {
              href: routes.equipment,
              title: "Equipment ID labels",
              description:
                "AHU, FCU, condenser, and fan plates engraved locally in Perth.",
            },
            {
              href: routes.valves,
              title: "Valve tags",
              description: "Engraved Traffolyte tags for plant-room valves.",
            },
            {
              href: routes.hvac,
              title: "HVAC-R labels",
              description:
                "Mechanical services labels for equipment IDs and valve tags.",
            },
          ]}
        />
      </Section>

      <Section className="pt-0">
        <SectionHeading
          eyebrow="How it works"
          title="Design → checkout → nest / engrave → pickup or post"
        >
          You specify the legend online. We nest the job as SVG for LightBurn,
          engrave in WA, then you collect in Perth or we post Australia-wide.
        </SectionHeading>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Labels support the clear identification electricians use on{" "}
          <span className="text-foreground">AS/NZS 3000</span> boards. TraffLabels
          does not claim AS/NZS certification of the labels.
        </p>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Prefer a spreadsheet? Send a label schedule and TraffLabels returns an
          online proof with the price before anything is made. Each PO can be
          its own invoice line. TraffLabels supplies engraved labels Perth
          electrical and mechanical trades use on boards, valves, and plant.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href={routes.order}>Start an order</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={routes.switchboard}>Switchboard labels</Link>
          </Button>
        </div>
      </Section>

      <Section className="pt-0">
        <SectionHeading eyebrow="FAQ" title="Perth production, plain answers" />
        <FaqList items={faqs} />
      </Section>

      <CtaBand
        title="Ready to specify a legend?"
        body="Lay out a single plate in the TraffLabels designer, or start a trade job from the switchboard page."
        primary={{ href: routes.orderDesigner, label: "Open the designer" }}
        secondary={{ href: routes.switchboard, label: "Switchboard labels" }}
      />
    </>
  );
}
