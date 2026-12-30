import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { getPublicLegalDocument } from "@/modules/content-legal/service";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Privacy Policy & Data Rights",
  description:
    "How Hephzibah Media collects, stores, and protects client booking, media consent, and studio enquiry data under Ghana Data Protection Act 843.",
  alternates: {
    canonical: "/privacy",
  },
};

export default async function PrivacyPage() {
  const { current, history } = await getPublicLegalDocument("privacy");
  return <LegalDocumentView current={current} history={history} />;
}
