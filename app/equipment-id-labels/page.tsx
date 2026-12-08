import type { Metadata } from "next";
import { TopicPage, type TopicContent } from "@/components/topic-page";
import {
  equipmentDescription,
  equipmentTitle,
  withPageMeta,
} from "@/lib/seo-copy";
import { routes } from "@/lib/site";

const topic: TopicContent = {
  path: routes.equipment,
  crumb: "Equipment ID labels",
  eyebrow: "Plant",
  title: "Equipment ID labels for AHUs, FCUs, condensers, and fans",
  lede: "TraffLabels makes engraved labels Perth mechanical contractors use to identify AHUs, FCUs, condensers, and fans. Plates are Traffolyte, engraved locally in Perth, and every plate has 3M adhesive backing.",
  description: equipmentDescription,
  sections: [
    {
      eyebrow: "What to mark",
      title: "The plant tag the drawing already uses",
      intro:
        "An equipment ID plate carries the unit name the mechanical drawings use, so the label on the casing matches the schedule in the plant room. The lettering is the laminate core, not ink on vinyl.",
      cards: [
        {
          title: "AHU",
          description:
            "Air-handling unit IDs for supply and return plant: the unit tag, and a short duty line when the schedule calls for it.",
        },
        {
          title: "FCU",
          description:
            "Fan coil units in ceilings and risers, where a small engraved plate stays readable after the ceiling is closed.",
        },
        {
          title: "Condensers and fans",
          description:
            "Outdoor condensers, exhaust fans, and supply fans. Same Traffolyte plate, sized to the legend you send.",
        },
      ],
    },
    {
      eyebrow: "How to order",
      title: "Spreadsheet first, proof before anything is made",
      intro:
        "Design one plate online, or send a label schedule as a spreadsheet. For a spreadsheet schedule, TraffLabels sends an online proof with the price before anything is made. Each PO can be its own invoice line.",
      notes: [
        "There is no minimum order. A single replacement ID or a full plant schedule is a normal job. Every plate has 3M adhesive backing, and the work is engraved locally in Perth.",
        "A schedule can use the same columns as the online list: colour, width, height, text, and qty, in millimetres. Unusual colours may take longer than a standard pair.",
      ],
    },
  ],
  faqTitle: "Equipment ID plates",
  faq: [
    {
      question: "Where are equipment ID labels made?",
      answer:
        "Locally in Perth. TraffLabels engraves the plates here and can post them across Western Australia and Australia.",
    },
    {
      question: "How do I order plates for an AHU, FCU, condenser, or fan?",
      answer:
        "Send a label schedule as a spreadsheet. TraffLabels sends an online proof with the price before anything is made.",
    },
    {
      question: "What backing do the plates use?",
      answer: "Every plate has 3M adhesive backing.",
    },
    {
      question: "Can each purchase order be shown on its own?",
      answer: "Yes. Each PO can be its own invoice line.",
    },
  ],
  related: [
    {
      href: routes.hvac,
      title: "HVAC-R and mechanical services",
      description: "Plant IDs and valve tags for mechanical contractors.",
    },
    {
      href: routes.valves,
      title: "Valve tags",
      description: "Engraved tags for isolating valves and other plant valves.",
    },
    {
      href: routes.switchboard,
      title: "Switchboard labels",
      description: "Circuit IDs and isolator legends for the electrical board.",
    },
    {
      href: routes.hub,
      title: "Traffolyte labels Perth",
      description: "Hub for WA production, shipping, and how to order.",
    },
    {
      href: routes.whatIs,
      title: "What is Traffolyte?",
      description: "Why engraving laminate is specified instead of vinyl.",
    },
  ],
  cta: {
    title: "Send an equipment schedule",
    body: "Upload a list in the order page, or email the spreadsheet and TraffLabels will proof it before anything is engraved.",
    primary: { href: routes.orderUpload, label: "Upload a list" },
    secondary: { href: routes.contact, label: "Email a schedule" },
  },
};

export const metadata: Metadata = withPageMeta(routes.equipment, {
  title: equipmentTitle,
  description: equipmentDescription,
});

export default function EquipmentIdLabelsPage() {
  return <TopicPage topic={topic} />;
}
