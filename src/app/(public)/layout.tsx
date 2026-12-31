import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WelcomeSplash } from "@/components/layout/welcome-splash";
import { BackToTop } from "@/components/ui/back-to-top";
import { getPublicSiteSettings } from "@/modules/catalog/service";

export const revalidate = 3600;

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSiteSettings();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: settings.business_name,
    url: siteUrl,
    email: settings.contact_email,
    telephone: settings.phone_e164 ?? settings.whatsapp_e164,
    address: {
      "@type": "PostalAddress",
      streetAddress: settings.address_text ?? "Accra",
      addressCountry: "GH",
    },
    areaServed: "Ghana",
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--black)] text-[var(--white)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-[2px] focus:bg-[var(--cyan)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--btn-action-text)]"
      >
        Skip to main content
      </a>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(localBusinessJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <WelcomeSplash businessName={settings.business_name} />
      <SiteHeader
        businessName={settings.business_name}
        whatsappE164={settings.whatsapp_e164}
        instagramUrl={settings.social?.instagram}
        tiktokUrl={settings.social?.tiktok}
        disciplineCovers={{
          photography: settings.social?.discipline_cover_photography,
          videography: settings.social?.discipline_cover_videography,
          design: settings.social?.discipline_cover_design,
        }}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <BackToTop />
    </div>
  );
}
