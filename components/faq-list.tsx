"use client";

import type { ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export type FaqLink = {
  href: string;
  phrase: string;
};

export type FaqItem = {
  question: string;
  /** Visible answer, also used verbatim as FAQPage acceptedAnswer text. */
  answer: string;
  links?: FaqLink[];
};

function AnswerText({ item }: { item: FaqItem }) {
  const links = item.links ?? [];
  if (links.length === 0) return <p>{item.answer}</p>;

  const nodes: ReactNode[] = [];
  let rest = item.answer;
  let key = 0;
  while (rest.length > 0) {
    let next: { index: number; link: FaqLink } | null = null;
    for (const link of links) {
      const index = rest.indexOf(link.phrase);
      if (index >= 0 && (next === null || index < next.index)) {
        next = { index, link };
      }
    }
    if (!next) {
      nodes.push(<span key={key}>{rest}</span>);
      break;
    }
    if (next.index > 0) {
      nodes.push(<span key={key}>{rest.slice(0, next.index)}</span>);
      key += 1;
    }
    nodes.push(
      <a key={key} href={next.link.href}>
        {next.link.phrase}
      </a>,
    );
    key += 1;
    rest = rest.slice(next.index + next.link.phrase.length);
  }

  return <p>{nodes}</p>;
}

export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <Accordion type="single" collapsible className="border-t">
      {items.map((item, index) => (
        <AccordionItem key={item.question} value={`faq-${index}`}>
          <AccordionTrigger>{item.question}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">
            <AnswerText item={item} />
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
