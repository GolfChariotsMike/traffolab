import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { PageHero } from "@/components/page-hero";
import { Section } from "@/components/section";
import { JsonLd } from "@/components/json-ld";
import { SALES_EMAIL } from "@/lib/account-application-copy";
import { contactDescription, contactTitle, withPageMeta } from "@/lib/seo-copy";
import { productName, routes } from "@/lib/site";
import {
  breadcrumbNode,
  localBusinessNode,
  organizationNode,
  webPageNode,
  websiteNode,
} from "@/lib/structured-data";

export const metadata: Metadata = withPageMeta(routes.contact, {
  title: contactTitle,
  description: contactDescription,
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={[
          organizationNode(),
          localBusinessNode(),
          websiteNode(),
          webPageNode({
            type: "ContactPage",
            name: contactTitle,
            description: contactDescription,
            path: routes.contact,
          }),
          breadcrumbNode([
            { name: "Home", path: routes.home },
            { name: "Contact", path: routes.contact },
          ]),
        ]}
      />
      <PageHero
        eyebrow={productName}
        title="Contact us"
        lede={
          <>
            Attach a schedule, spreadsheet, PDF, or photo, or type the job. Email{" "}
            <a
              href={`mailto:${SALES_EMAIL}`}
              className="underline underline-offset-2"
            >
              {SALES_EMAIL}
            </a>
            . TraffLabels engraves Traffolyte labels locally in Perth.
          </>
        }
        crumbs={[{ label: "Contact" }]}
      />
      <Section>
        <ContactForm />
      </Section>
    </>
  );
}
