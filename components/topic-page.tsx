import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CtaBand } from "@/components/cta-band";
import { FaqList, type FaqItem } from "@/components/faq-list";
import { PageHero } from "@/components/page-hero";
import { RelatedLinks, type RelatedLink } from "@/components/related-links";
import { Section, SectionHeading } from "@/components/section";
import { JsonLd } from "@/components/json-ld";
import { routes } from "@/lib/site";
import { breadcrumbNode, faqPageNode, serviceNode } from "@/lib/structured-data";

export type TopicSection = {
  eyebrow?: string;
  title: string;
  intro: string;
  cards?: { title: string; description: string }[];
  notes?: string[];
};

export type TopicContent = {
  path: string;
  crumb: string;
  eyebrow: string;
  title: string;
  lede: string;
  description: string;
  sections: TopicSection[];
  faqTitle: string;
  faq: FaqItem[];
  related: RelatedLink[];
  cta: {
    title: string;
    body: string;
    primary: { href: string; label: string };
    secondary?: { href: string; label: string };
  };
};

export function TopicPage({ topic }: { topic: TopicContent }) {
  return (
    <>
      <JsonLd
        data={[
          serviceNode({
            name: topic.title,
            description: topic.description,
            path: topic.path,
            areaName: "Perth",
          }),
          faqPageNode({
            path: topic.path,
            items: topic.faq.map(({ question, answer }) => ({ question, answer })),
          }),
          breadcrumbNode([
            { name: "Home", path: routes.home },
            { name: topic.crumb, path: topic.path },
          ]),
        ]}
      />
      <PageHero
        eyebrow={topic.eyebrow}
        title={topic.title}
        lede={topic.lede}
        crumbs={[{ label: topic.crumb }]}
      />

      {topic.sections.map((section, index) => (
        <Section key={section.title} className={index === 0 ? undefined : "pt-0"}>
          <SectionHeading eyebrow={section.eyebrow} title={section.title}>
            {section.intro}
          </SectionHeading>
          {section.cards ? (
            <div className="grid gap-4 md:grid-cols-3">
              {section.cards.map((card) => (
                <Card key={card.title}>
                  <CardHeader>
                    <CardTitle>{card.title}</CardTitle>
                    <CardDescription>{card.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          ) : null}
          {section.notes?.map((note) => (
            <p key={note} className="max-w-3xl text-sm text-muted-foreground">
              {note}
            </p>
          ))}
        </Section>
      ))}

      <Section className="pt-0">
        <SectionHeading eyebrow="FAQ" title={topic.faqTitle} />
        <FaqList items={topic.faq} />
      </Section>

      <Section className="pt-0">
        <SectionHeading eyebrow="Related" title="Material, trades, and the Perth hub" />
        <RelatedLinks links={topic.related} />
      </Section>

      <CtaBand
        title={topic.cta.title}
        body={topic.cta.body}
        primary={topic.cta.primary}
        secondary={topic.cta.secondary}
      />
    </>
  );
}
