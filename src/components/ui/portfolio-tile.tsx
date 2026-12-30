import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { resolveImageUrl, resolveVideoPosterUrl } from "@/lib/media";
import type { PortfolioItem } from "@/modules/portfolio/schema";
import { RecDot, ShotCaption } from "./viewfinder";

export function PortfolioTile({ item }: { item: PortfolioItem }) {
  const cover = item.cover_asset;
  const imgUrl =
    cover?.type === "video_embed" && cover.video_provider && cover.video_id
      ? resolveVideoPosterUrl(cover.poster_public_id, cover.video_provider, cover.video_id, {
          width: 900,
        })
      : resolveImageUrl(cover?.cloudinary_public_id ?? cover?.poster_public_id, { width: 900 });
  const width = cover?.width ?? 1600;
  const height = cover?.height ?? 1067;
  const year = item.shot_on
    ? item.shot_on.slice(0, 4)
    : item.published_at
      ? item.published_at.slice(0, 4)
      : null;
  const countLabel =
    cover?.type === "video_embed" && cover.duration_seconds
      ? `${Math.floor(cover.duration_seconds / 60)}:${String(cover.duration_seconds % 60).padStart(2, "0")}`
      : item.media_count
        ? `${item.media_count} ${item.media_count === 1 ? "FRAME" : "FRAMES"}`
        : null;

  return (
    <article className="group overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--ink-2)] transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-[var(--cyan)]/50 hover:shadow-[var(--card-shadow)]">
      <Link
        href={`/portfolio/${item.slug}`}
        className={`block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cyan)] ${
          item.kind === "videography" ? "vf-rec-tile" : ""
        }`}
      >
        <div
          className="relative w-full overflow-hidden bg-[var(--black)]"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          <img
            src={imgUrl}
            alt={cover?.alt_text ?? item.title}
            width={width}
            height={height}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            aria-hidden="true"
          />
          {item.kind === "videography" && (
            <div className="absolute left-3.5 top-3.5 rounded-full border border-white/15 bg-black/75 px-3 py-1 backdrop-blur-md">
              <RecDot label="FILM" onDark />
            </div>
          )}
        </div>

        <div className="space-y-1.5 p-5">
          <ShotCaption
            parts={[item.occasion_name ?? item.kind, item.location_text, year, countLabel]}
          />
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-serif-display text-2xl font-medium leading-tight text-[var(--white)] transition-colors duration-200 group-hover:text-[var(--cyan)]">
              {item.title}
            </h3>
            <ArrowUpRight
              className="mt-1 h-4 w-4 shrink-0 text-[var(--grey)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--cyan)]"
              aria-hidden="true"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
