import crypto from "node:crypto";
import { expect, test } from "@playwright/test";

const BASE32_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function decodeBase32(secret: string): Buffer {
  const clean = secret.replace(/[\s=]/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_CHARS.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function generateTotp(secretBase32: string): string {
  const counter = Math.floor(Date.now() / 1000 / 30);
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", decodeBase32(secretBase32)).update(counterBuf).digest();
  const offset = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const binCode =
    (((hmac[offset] ?? 0) & 0x7f) << 24) |
    (((hmac[offset + 1] ?? 0) & 0xff) << 16) |
    (((hmac[offset + 2] ?? 0) & 0xff) << 8) |
    ((hmac[offset + 3] ?? 0) & 0xff);
  return String(binCode % 1_000_000).padStart(6, "0");
}

const PUBLIC_ROUTES = [
  "/",
  "/services",
  "/services/photography",
  "/services/videography",
  "/services/design",
  "/portfolio",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/book",
  "/terms",
  "/privacy",
  "/booking-policy",
  "/testimonials",
  "/admin/sign-in",
];

const ADMIN_GET_ENDPOINTS = [
  "/api/admin/auth/me",
  "/api/admin/dashboard",
  "/api/admin/bookings",
  "/api/admin/blocked-dates",
  "/api/admin/services",
  "/api/admin/packages",
  "/api/admin/portfolio-items",
  "/api/admin/hero-slides",
  "/api/admin/enquiries",
  "/api/admin/faqs",
  "/api/admin/testimonials",
  "/api/admin/legal-documents",
  "/api/admin/settings",
  "/api/admin/team",
  "/api/admin/metrics",
  "/api/admin/telemetry",
  "/api/admin/outbox",
];

const ADMIN_PAGES = [
  "/admin",
  "/admin/bookings",
  "/admin/calendar",
  "/admin/portfolio",
  "/admin/hero-slides",
  "/admin/content",
  "/admin/enquiries",
  "/admin/settings",
  "/admin/team",
];

test.describe("Full Frontend & Backend Endpoint Verification", () => {
  test("splash curtain opens on fresh visit and lifts cleanly on Enter Studio", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: /Enter Studio/i }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("all public frontend routes render 200 with zero pageerrors and zero horizontal overflow", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.addInitScript(() => {
      window.sessionStorage.setItem("hm_welcome_splash_seen_v3", "1");
    });

    const pageErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(`${page.url()}: ${err.message}`));
    page.on("response", (res) => {
      if (res.status() >= 500) {
        failedResponses.push(`${res.status()} ${res.url()}`);
      }
    });

    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Route ${route} HTTP status`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2
      );
      expect(hasOverflow, `Horizontal overflow on ${route}`).toBe(false);
    }

    // Verify robots.txt and sitemap.xml
    const robots = await page.request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const sitemap = await page.request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);

    expect(failedResponses, "5xx responses").toEqual([]);
    expect(pageErrors, "Uncaught pageerrors").toEqual([]);
  });

  test("all public & cron backend API endpoints respond accurately and enforce auth on admin APIs", async ({
    request,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Backend API sweep runs once on desktop project");
    test.setTimeout(120_000);
    // 1. Health endpoint
    const health = await request.get("/api/health");
    expect(health.status()).toBe(200);
    const healthJson = (await health.json()) as { ok?: boolean };
    expect(healthJson.ok).toBe(true);

    // 2. Availability endpoint
    const today = new Date().toISOString().slice(0, 10);
    const future = new Date(Date.now() + 60 * 86400_000).toISOString().slice(0, 10);
    const avail = await request.get(`/api/availability?from=${today}&to=${future}`);
    expect(avail.status()).toBe(200);
    const availJson = (await avail.json()) as { dates?: unknown };
    expect(Array.isArray(availJson.dates)).toBe(true);

    // 3. Public enquiry validation + submission
    const badEnquiry = await request.post("/api/enquiries", {
      data: { name: "", email: "not-an-email", message: "" },
    });
    expect([400, 422]).toContain(badEnquiry.status());

    const goodEnquiry = await request.post("/api/enquiries", {
      data: {
        name: "Ama Serwaa",
        email: "ama.e2e@example.com",
        phone: "024 123 4567",
        message: "Checking availability for an anniversary shoot in Accra.",
        consentAccepted: true,
        privacyVersion: "1.0",
      },
    });
    expect(goodEnquiry.status()).toBe(201);

    // 4. Unauthenticated admin endpoints MUST return 401
    for (const ep of ADMIN_GET_ENDPOINTS) {
      const res = await request.get(ep);
      expect(res.status(), `Unauthenticated ${ep} should be 401`).toBe(401);
    }

    // 5. Cron endpoint rejects missing secret and accepts valid Bearer secret
    const badCron = await request.get("/api/cron/send-email");
    expect(badCron.status()).toBe(401);

    const cronSecret = process.env.CRON_SECRET ?? "hephzibah-e2e-cron-secret-2026";
    const goodCron = await request.get("/api/cron/send-email", {
      headers: { Authorization: `Bearer ${cronSecret}` },
    });
    expect(goodCron.status()).toBe(200);
  });

  test("authenticated admin sign-in (with password eye toggle), all admin API endpoints, CRUD, and admin pages work", async ({
    page,
  }, testInfo) => {
    // Run admin API/UI sweep once on desktop project to avoid duplicate seed mutations
    test.skip(testInfo.project.name !== "desktop", "Admin full sweep runs on desktop project");
    test.setTimeout(120_000);

    const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "";
    const totpSecret = process.env.E2E_OWNER_TOTP_SECRET ?? "";
    test.skip(!adminPassword || !totpSecret, "E2E_ADMIN_PASSWORD and E2E_OWNER_TOTP_SECRET required");

    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(`${page.url()}: ${err.message}`));

    await page.goto("/admin/sign-in");

    // Verify password eye toggle works
    const passwordInput = page.locator("#admin-password");
    await expect(passwordInput).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(passwordInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(passwordInput).toHaveAttribute("type", "password");

    // Sign in (handles both localhost direct login and production TOTP step)
    await page.locator("#admin-email").fill("owner@hephzibahmedia.com");
    await passwordInput.fill(adminPassword);
    const [signInRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/admin/auth/sign-in") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Continue to authenticator|Sign in to desk/i }).click(),
    ]);
    expect(signInRes.status(), "POST /api/admin/auth/sign-in status").toBe(200);
    const signInBody = (await signInRes.json()) as { nextStep?: string };

    if (signInBody.nextStep === "verify_totp") {
      const totpField = page.locator("#admin-totp");
      await expect(totpField).toBeVisible();
      await totpField.fill(generateTotp(totpSecret));
      await page.getByRole("button", { name: /Verify.*enter desk/i }).click();
    }
    await page.waitForURL((url) => url.pathname === "/admin", { timeout: 60_000, waitUntil: "domcontentloaded" });

    // Hit all 17 authenticated admin GET endpoints via page.request (shares session cookie)
    for (const ep of ADMIN_GET_ENDPOINTS) {
      const res = await page.request.get(ep);
      expect(res.status(), `Authenticated GET ${ep}`).toBe(200);
    }

    // Verify all 9 admin desk pages render 200 without crashing
    for (const route of ADMIN_PAGES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Admin page ${route}`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    }

    // Test real CRUD on /api/admin/faqs (POST -> DELETE)
    const createFaq = await page.request.post("/api/admin/faqs", {
      data: {
        question: "E2E Playwright FAQ Check",
        answer: "Verified end-to-end via Playwright browser and API.",
        sort_order: 99,
        is_published: true,
      },
    });
    expect(createFaq.status()).toBe(201);
    const createdFaqJson = (await createFaq.json()) as { id?: string; faq?: { id?: string } };
    const faqId = createdFaqJson.id ?? createdFaqJson.faq?.id;
    expect(faqId).toBeTruthy();

    const delFaq = await page.request.delete(`/api/admin/faqs?id=${faqId}`);
    expect(delFaq.status()).toBe(200);

    // Sign out
    const signOut = await page.request.post("/api/admin/auth/sign-out");
    expect(signOut.status()).toBe(200);

    const afterSignOut = await page.request.get("/api/admin/auth/me");
    expect(afterSignOut.status()).toBe(401);

    expect(pageErrors, "Admin pageerrors").toEqual([]);
  });
});
