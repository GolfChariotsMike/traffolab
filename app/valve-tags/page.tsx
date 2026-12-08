import type { Metadata } from "next";
import { TopicPage, type TopicContent } from "@/components/topic-page";
import { valveDescription, valveTitle, withPageMeta } from "@/lib/seo-copy";
import { routes } from "@/lib/site";

const topic: TopicContent = {
  path: routes.valves,
  crumb: "Valve tags",
  eyebrow: "Mechanical",
  title: "Valve tags for Perth plant rooms",
  lede: "Engraved Traffolyte valve tags for isolating valves and other mechanical valves in Perth plant rooms. TraffLabels engraves them locally in Perth. Every plate has 3M adhesive backing.",
  description: valveDescription,
  sections: [
    {
      eyebrow: "What to put on the tag",
      title: "The valve ID the fitter already knows",
      intro:
        "A valve tag is a short engraved legend: the valve number, the service, or both. It is Traffolyte, so the text is the core of the sheet rather than a print that solvents wipe off.",
      cards: [
        {
          title: "Isolating valves",
          description:
            "Tags for isolating valves on chilled water, heating water, and other mechanical services, using the ID from your schedule.",
        },
        {
          title: "Strainers and other valves",
          description:
            "The same plate works for strainers and the rest of the valve schedule. You set the legend, size, and colour pair.",
        },
        {
          title: "Plant-room sets",
          description:
            "Order one replacement tag or the full valve list for a plant room. No minimum order.",
        },
      ],
    },
    {
      eyebrow: "How to order",
      title: "Send the valve schedule, then approve the proof",
      intro:
        "Send a label schedule as a spreadsheet, or lay out a single tag in the designer. For a spreadsheet schedule, TraffLabels sends an online proof with the price before anything is made. Each PO can be its own invoice line.",
      notes: [
        "Valve tags are engraved locally in Perth and every plate has 3M adhesive backing. Colour, width, height, text, and qty are enough for the schedule. Width and height are millimetres.",
      ],
    },
  ],
  faqTitle: "Valve tag orders",
  faq: [
    {
      question: "Are valve tags made in Perth?",
      answer: "Yes. Valve tags are engraved locally in Perth from Traffolyte.",
    },
    {
      question: "Can I send a valve schedule?",
      answer:
        "Send the valve schedule as a spreadsheet. You get an online proof with the price before anything is made.",
    },
    {
      question: "What holds the tag on?",
      answer: "Every plate has 3M adhesive backing.",
    },
    {
      question: "Can one job cover more than one purchase order?",
      answer: "Each PO can be its own invoice line.",
    },
  ],
  related: [
    {
      href: routes.equipment,
      title: "Equipment ID labels",
      description: "AHU, FCU, condenser, and fan plates from the same workshop.",
    },
    {
      href: routes.hvac,
      title: "HVAC-R and mechanical services",
      description: "Labels for mechanical contractors across the plant.",
    },
    {
      href: routes.whatIs,
      title: "What is Traffolyte?",
      description: "Engraving laminate versus a sticker on a valve.",
    },
    {
      href: routes.hub,
      title: "Traffolyte labels Perth",
      description: "WA production and how Perth orders are made.",
    },
    {
      href: routes.switchboard,
      title: "Switchboard labels",
      description: "Circuit IDs when the job includes the electrical board.",
    },
  ],
  cta: {
    title: "Send a valve schedule",
    body: "Upload the list, or email the spreadsheet for an online proof with the price before anything is engraved.",
    primary: { href: routes.contact, label: "Email a schedule" },
    secondary: { href: routes.orderDesigner, label: "Open the designer" },
  },
};

export const metadata: Metadata = withPageMeta(routes.valves, {
  title: valveTitle,
  description: valveDescription,
});

export default function ValveTagsPage() {
  return <TopicPage topic={topic} />;
}
