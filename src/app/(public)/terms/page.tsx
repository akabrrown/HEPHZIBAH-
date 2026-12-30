import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { getPublicLegalDocument } from "@/modules/content-legal/service";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Studio Terms and Conditions",
  description:
    "Read the website terms, licensing, and commissioned photography, videography, and graphic design service conditions for Hephzibah Media in Accra.",
  alternates: {
    canonical: "/terms",
  },
};

export default async function TermsPage() {
  const { current, history } = await getPublicLegalDocument("terms");
  return <LegalDocumentView current={current} history={history} />;
}
