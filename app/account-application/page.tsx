import type { Metadata } from "next";
import { ApplicationForm } from "@/components/account-application/application-form";
import { privatePageMeta, withPageMeta } from "@/lib/seo-copy";

export const metadata: Metadata = withPageMeta("/account-application/", {
  ...privatePageMeta.account,
  index: false,
});

export default function AccountApplicationPage() {
  return <ApplicationForm />;
}
