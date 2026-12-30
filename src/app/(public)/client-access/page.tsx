import type { Metadata } from "next";
import { ClientAccessForm } from "@/components/booking/client-access-form";
import { PageHeading } from "@/components/ui/page-heading";
import { buildWhatsAppUrl } from "@/lib/dates";
import { getPublicSiteSettings } from "@/modules/catalog/service";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Client Gallery & Booking Access",
  description:
    "Access your private Hephzibah Media booking status, review your quote, and download your finished photography, video, or graphic design gallery.",
  alternates: {
    canonical: "/client-access",
  },
};

export default async function ClientAccessPage() {
  const settings = await getPublicSiteSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsapp_e164,
    `Hello ${settings.business_name}, I need help accessing my booking status or gallery download link.`
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:py-20 space-y-10">
      <header className="border-b border-[var(--hairline)] pb-8">
        <PageHeading
          title="Client Access"
          description="Enter your booking reference and email to receive a fresh private link to your quote, booking status, and finished gallery download."
        />
      </header>

      <ClientAccessForm whatsappUrl={whatsappUrl} />

      <section className="space-y-2 border-t border-[var(--hairline)] pt-6 text-xs leading-relaxed text-[var(--grey)]">
        <p className="font-semibold text-[var(--white)]">How private delivery works</p>
        <p>
          Every client gallery is protected by a private tokenized link sent directly to your booking email. Requesting a fresh link immediately expires older links for your privacy.
        </p>
      </section>
    </div>
  );
}
