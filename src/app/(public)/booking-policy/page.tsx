import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document-view";
import { getPublicLegalDocument } from "@/modules/content-legal/service";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Booking & Cancellation Policy",
  description:
    "Review quote validity, deposit rules, date locking, rescheduling windows, and cancellation terms for photography, film, and design at Hephzibah Media.",
  alternates: {
    canonical: "/booking-policy",
  },
};

export default async function BookingPolicyPage() {
  const { current, history } = await getPublicLegalDocument("booking-policy");
  return <LegalDocumentView current={current} history={history} />;
}
