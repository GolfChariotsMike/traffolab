import type { Metadata } from "next";
import { TopicPage, type TopicContent } from "@/components/topic-page";
import { hvacDescription, hvacTitle, withPageMeta } from "@/lib/seo-copy";
import { routes } from "@/lib/site";

const topic: TopicContent = {
  path: routes.hvac,
  crumb: "HVAC-R labels",
  eyebrow: "HVAC-R",
  title: "HVAC-R and mechanical services labels",
  lede: "Traffolyte labels for Perth HVAC-R and mechanical services contractors: equipment IDs, valve tags, and other plant legends. Engraved locally in Perth, with 3M adhesive backing on every plate.",
  description: hvacDescription,
  sections: [
    {
      eyebrow: "Who orders",
      title: "Mechanical services, one plate style",
      intro:
        "HVAC-R and mechanical services jobs mix equipment IDs and valve tags on the same visit. TraffLabels engraves both from Traffolyte in Perth, so the plant room and the valves use the same material.",
      cards: [
        {
          title: "Equipment IDs",
          description:
            "AHUs, FCUs, condensers, and fans. The plate uses the unit tag from your schedule.",
        },
        {
          title: "Valve tags",
          description:
            "Isolating valves and the rest of the valve list, engraved as their own legends.",
        },
        {
          title: "Boards on the same job",
          description:
            "When the mechanical job includes a switchboard, circuit IDs are a separate schedule on the same Traffolyte.",
        },
      ],
    },
    {
      eyebrow: "How to order",
      title: "One spreadsheet, a proof, then the laser",
      intro:
        "Send a label schedule as a spreadsheet. TraffLabels sends an online proof with the price before anything is made. Each PO can be its own invoice line, which keeps a mechanical services job split the way your accounts expect.",
      notes: [
        "Labels are engraved locally in Perth. Every plate has 3M adhesive backing. There is no minimum order, and you can still design a single legend online if the job is one plate.",
      ],
    },
  ],
  faqTitle: "Mechanical services labels",
  faq: [
    {
      question: "Do you label both plant and valves?",
      answer:
        "Yes. HVAC-R and mechanical services labels cover equipment IDs such as AHUs, FCUs, condensers, and fans, and valve tags for the same plant.",
    },
    {
      question: "Where are they made?",
      answer:
        "Locally in Perth, on Traffolyte, with 3M adhesive backing on every plate.",
    },
    {
      question: "Can a mechanical contractor send one spreadsheet for a job?",
      answer:
        "Yes. Send a label schedule as a spreadsheet and TraffLabels returns an online proof with the price before anything is made. Each PO can be its own invoice line.",
    },
  ],
  related: [
    {
      href: routes.equipment,
      title: "Equipment ID labels",
      description: "AHU, FCU, condenser, and fan identification plates.",
    },
    {
      href: routes.valves,
      title: "Valve tags",
      description: "Engraved valve tags for Perth plant rooms.",
    },
    {
      href: routes.switchboard,
      title: "Switchboard labels",
      description: "Circuit IDs and isolators when the board is part of the job.",
    },
    {
      href: routes.hub,
      title: "Traffolyte labels Perth",
      description: "Metro hub for design, engraving, and shipping.",
    },
    {
      href: routes.whatIs,
      title: "What is Traffolyte?",
      description: "How engraving laminate differs from vinyl.",
    },
  ],
  cta: {
    title: "Send a mechanical services schedule",
    body: "Email the spreadsheet for an online proof, or start a single plate in the designer.",
    primary: { href: routes.contact, label: "Email a schedule" },
    secondary: { href: routes.order, label: "Order online" },
  },
};

export const metadata: Metadata = withPageMeta(routes.hvac, {
  title: hvacTitle,
  description: hvacDescription,
});

export default function HvacMechanicalLabelsPage() {
  return <TopicPage topic={topic} />;
}
