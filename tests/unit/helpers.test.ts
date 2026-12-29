import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  buildWhatsAppUrl,
  getAccraTodayIso,
  normalizeGhanaPhone,
} from "@/lib/dates";
import { formatGhsFromMinor, toMinorUnits } from "@/lib/money";
import {
  generateAccessToken,
  generateBookingReference,
  hashAccessToken,
  safeCompare,
} from "@/lib/tokens";
import { generateTotpCode, verifyTotpCode } from "@/lib/auth";
import hephzibahImageLoader from "@/lib/image-loader";
import { resolveImageUrl } from "@/lib/media";
import robots from "@/app/robots";
import { canTransitionBooking } from "@/modules/booking/schema";
import { verifyBookingAccessToken } from "@/modules/booking/service";
import { mediaAssetPatchSchema } from "@/modules/portfolio/schema";
import { sanitizeCsvCell } from "@/lib/csv";

describe("money helpers", () => {
  it("formats whole and fractional GHS values from integer pesewas", () => {
    expect(formatGhsFromMinor(150000)).toBe("GHS 1,500");
    expect(formatGhsFromMinor(150050)).toBe("GHS 1,500.50");
    expect(toMinorUnits(250.75)).toBe(25075);
  });
});

describe("date and Ghana phone helpers", () => {
  it("normalizes Ghanaian phone numbers into E.164 format", () => {
    expect(normalizeGhanaPhone("024 123 4567")).toBe("+233241234567");
    expect(normalizeGhanaPhone("233241234567")).toBe("+233241234567");
    expect(normalizeGhanaPhone("+233209876543")).toBe("+233209876543");
    expect(normalizeGhanaPhone("123")).toBeNull();
  });

  it("computes Accra ISO dates and WhatsApp click-to-chat URLs", () => {
    const today = getAccraTodayIso(new Date("2026-11-17T22:00:00Z"));
    expect(today).toBe("2026-11-17");
    expect(addDaysIso(today, 3)).toBe("2026-11-20");
    expect(buildWhatsAppUrl("+233240000000", "Hello HM-2611-K7P4D")).toBe(
      "https://wa.me/233240000000?text=Hello%20HM-2611-K7P4D"
    );
  });
});

describe("tokens and TOTP verification", () => {
  it("generates booking references matching the database regex", () => {
    for (let i = 0; i < 20; i++) {
      const ref = generateBookingReference(new Date("2026-11-17T08:00:00Z"));
      expect(ref).toMatch(/^HM-2611-[A-Z2-9]{5}$/);
    }
  });

  it("hashes access tokens consistently and compares timing-safely", () => {
    const token = generateAccessToken();
    expect(token).toHaveLength(64);
    const hashA = hashAccessToken(token);
    const hashB = hashAccessToken(token);
    expect(safeCompare(hashA, hashB)).toBe(true);
    expect(safeCompare(hashA, hashAccessToken("wrong-token"))).toBe(false);
  });

  it("validates RFC 6238 TOTP codes across drift tolerance", () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const bytes = crypto.randomBytes(16);
    const secret = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
    const now = 1763360000000;
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, code, now + 29_000)).toBe(true);
    const wrongCode = code === "000000" ? "000001" : "000000";
    expect(verifyTotpCode(secret, wrongCode, now)).toBe(false);
  });
});

describe("state machine and CSV injection guards", () => {
  it("matches database booking transition rules", () => {
    expect(canTransitionBooking("new", "reviewing")).toBe(true);
    expect(canTransitionBooking("quoted", "accepted")).toBe(true);
    expect(canTransitionBooking("quoted", "completed")).toBe(false);
    expect(canTransitionBooking("new", "confirmed")).toBe(false);
    expect(canTransitionBooking("expired", "reviewing")).toBe(true);
  });

  it("neutralizes spreadsheet formula prefixes in CSV cells", () => {
    expect(sanitizeCsvCell("=cmd|' /C calc'!A0")).toBe('"\'=cmd|\' /C calc\'!A0"');
    expect(sanitizeCsvCell("+233240000000")).toBe('"\'+233240000000"');
    expect(sanitizeCsvCell("Normal Venue")).toBe('"Normal Venue"');
  });
});

describe("media helpers and booking token verification", () => {
  it("transforms Cloudinary HTTPS URLs with f_auto,q_auto and optional width without duplicating transforms", () => {
    const rawUrl = "https://res.cloudinary.com/demo/image/upload/v123/hephzibah/sample.jpg";
    expect(resolveImageUrl(rawUrl, { width: 600 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600,c_limit,v123/hephzibah/sample.jpg"
    );
    const alreadyTransformed =
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/v123/sample.jpg";
    expect(resolveImageUrl(alreadyTransformed, { width: 600 })).toBe(alreadyTransformed);
    expect(resolveImageUrl("//evil.example/redirect.jpg")).toBe("/media/fallback-frame.svg");
    expect(resolveImageUrl("local/sample")).toBe("/media/sample.svg");
  });

  it("validates partial media asset patches and rejects blank alt_text", () => {
    expect(mediaAssetPatchSchema.safeParse({ is_cover: true }).success).toBe(true);
    expect(mediaAssetPatchSchema.safeParse({ position: 2, caption: null }).success).toBe(true);
    expect(mediaAssetPatchSchema.safeParse({ alt_text: "   " }).success).toBe(false);
  });

  it("enforces token length, revocation status, and 90-day inactivity expiry", () => {
    const raw = generateAccessToken();
    const hash = hashAccessToken(raw);
    const recent = new Date().toISOString();
    const expired = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();

    expect(verifyBookingAccessToken({ access_token_hash: hash, updated_at: recent }, raw)).toBe(true);
    expect(verifyBookingAccessToken({ access_token_hash: hash, updated_at: recent }, "short")).toBe(false);
    expect(verifyBookingAccessToken({ access_token_hash: "revoked", updated_at: recent }, raw)).toBe(false);
    expect(verifyBookingAccessToken({ access_token_hash: hash, updated_at: expired }, raw)).toBe(false);
  });

  it("offloads Cloudinary URLs and serves local /media assets with zero Vercel transforms", () => {
    expect(
      hephzibahImageLoader({
        src: "https://res.cloudinary.com/demo/image/upload/v1/hero.jpg",
        width: 1200,
        quality: 85,
      })
    ).toBe("https://res.cloudinary.com/demo/image/upload/f_auto,q_85,w_1200,c_limit/v1/hero.jpg");
    expect(hephzibahImageLoader({ src: "/media/logo-hephzibah-photography.jpg", width: 800 })).toBe(
      "/media/logo-hephzibah-photography.jpg"
    );
  });

  it("blocks aggressive AI crawlers and query-string URLs in robots.ts", () => {
    const cfg = robots();
    const rules = Array.isArray(cfg.rules) ? cfg.rules : [cfg.rules];
    const wildcard = rules.find((r) => r.userAgent === "*");
    const aiBots = rules.find((r) => Array.isArray(r.userAgent));
    expect(wildcard?.disallow).toContain("/*?*");
    expect(wildcard?.disallow).toContain("/admin/");
    expect(aiBots?.userAgent).toContain("GPTBot");
    expect(aiBots?.userAgent).toContain("PerplexityBot");
    expect(aiBots?.userAgent).toContain("meta-externalagent");
  });
});
