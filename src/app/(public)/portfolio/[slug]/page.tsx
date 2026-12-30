import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/luxury-motion";
import { ButtonLink } from "@/components/ui/button";
import { CollectionHero, PortfolioGalleryClient } from "@/components/ui/lightbox";
import { PortfolioTile } from "@/components/ui/portfolio-tile";
import { resolveImageUrl } from "@/lib/media";
import { getPublicPortfolioDetail, getPublicPortfolioList } from "@/modules/portfolio/service";

export const revalidate = 1800;

export async function generateStaticParams() {
  try {
    const items = await getPublicPortfolioList();
    return items.map((item) => ({ slug: item.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublicPortfolioDetail(slug);
  if (!item) return { title: "Portfolio item not found" };
  const baseDesc =
    item.summary && item.summary.length >= 120
      ? item.summary.slice(0, 158)
      : `${item.summary ? `${item.summary} ` : ""}Explore ${item.title}, a ${item.kind} collection captured by Hephzibah Media in ${item.location_text ?? "Accra, Ghana"}.`.slice(
          0,
          158
        );
  const coverRef = item.cover_asset?.cloudinary_public_id || item.cover_asset?.poster_public_id;
  const ogImage = coverRef
    ? coverRef.startsWith("http://") || coverRef.startsWith("https://") || coverRef.startsWith("/")
      ? coverRef
      : `/media/hephzibah-hero-bg.jpg`
    : `/media/hephzibah-hero-bg.jpg`;

  return {
    title: `${item.title} (${item.kind})`,
    description: baseDesc,
    alternates: {
      canonical: `/portfolio/${slug}`,
    },
    openGraph: {
      title: `${item.title} | Hephzibah Media`,
      description: baseDesc,
      images: [{ url: ogImage, alt: item.cover_asset?.alt_text || item.title }],
    },
  };
}

export default async function PortfolioItemPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getPublicPortfolioDetail(slug);
  if (!item) {
    notFound();
  }

  const related = (await getPublicPortfolioList({ kind: item.kind }))
    .filter((other) => other.id !== item.id)
    .slice(0, 2);

  const assets = item.media_assets ?? [];
  const coverAsset = assets.find((a) => a.is_cover) ?? assets[0] ?? item.cover_asset;
  const coverPublicId =
    coverAsset?.type === "video_embed"
      ? coverAsset.poster_public_id
      : coverAsset?.cloudinary_public_id;
  const coverUrl = resolveImageUrl(coverPublicId, { width: 1920 });
  const year = item.shot_on
    ? item.shot_on.slice(0, 4)
    : item.published_at
      ? item.published_at.slice(0, 4)
      : null;

  return (
    <div>
      {/* Full-bleed Parallax Collection Hero */}
      <CollectionHero
        title={item.title}
        summary={item.summary}
        kind={item.occasion_name ?? item.kind}
        location={item.location_text}
        year={year}
        photoCount={item.media_count ?? assets.length}
        coverUrl={coverUrl}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8">
          <Link
            href="/portfolio"
            className="font-ui inline-flex min-h-[44px] items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--grey)] transition-colors hover:text-[var(--cyan)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All collections</span>
          </Link>
        </div>

        {assets.length > 0 ? (
          <PortfolioGalleryClient
            assets={assets}
            title={item.title}
            slug={item.slug}
            totalCount={item.media_count ?? assets.length}
          />
        ) : (
          <p className="rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] p-8 text-sm text-[var(--grey)]">
            No media frames attached yet.
          </p>
        )}

        <Reveal className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-[var(--hairline)] bg-[var(--ink-2)] p-7 sm:p-9">
          <div>
            <h2 className="font-serif-display text-3xl font-medium text-[var(--white)]">
              Planning something similar?
            </h2>
            <p className="mt-1.5 text-sm text-[var(--grey)]">
              Send your date or brief and we will reply with an itemised quote within one working day.
            </p>
          </div>
          <ButtonLink
            href={`/book?kind=${item.kind}${item.occasion_id ? `&occasion=${item.occasion_id}` : ""}`}
            variant="primary"
          >
            Request a similar booking
          </ButtonLink>
        </Reveal>

        {related.length > 0 && (
          <section className="mt-16 border-t border-[var(--hairline)] pt-12">
            <h2 className="mb-8 font-serif-display text-3xl font-medium text-[var(--white)] sm:text-4xl">
              More {item.kind} collections
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:gap-8">
              {related.map((other) => (
                <PortfolioTile key={other.id} item={other} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
