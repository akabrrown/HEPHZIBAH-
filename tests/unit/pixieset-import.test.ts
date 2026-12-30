import { describe, expect, it } from "vitest";
import { extractPixiesetGallery, validatePixiesetUrl } from "@/modules/portfolio/pixieset";

describe("Pixieset gallery URL validation & extraction", () => {
  it("accepts valid HTTPS *.pixieset.com gallery URLs", () => {
    const parsed = validatePixiesetUrl("https://hephzibahphotography.pixieset.com/faceofpusag/");
    expect(parsed.hostname).toBe("hephzibahphotography.pixieset.com");
    expect(parsed.pathname).toBe("/faceofpusag/");
  });

  it("blocks non-HTTPS, private IPs, and non-Pixieset SSRF hosts", () => {
    expect(() =>
      validatePixiesetUrl("http://hephzibahphotography.pixieset.com/faceofpusag/")
    ).toThrow();
    expect(() => validatePixiesetUrl("https://169.254.169.254/latest/meta-data/")).toThrow();
    expect(() => validatePixiesetUrl("https://localhost:3000/admin")).toThrow();
    expect(() => validatePixiesetUrl("https://pixieset.com.evil.example/gallery")).toThrow();
  });

  it("extracts title and deduplicated high-res images while ignoring protect gifs and thumbnails", () => {
    const sampleHtml = `
      <html>
        <head>
          <meta property="og:title" content="FACE OF PUSAG" />
          <meta property="og:image" content="https://images.pixieset.com/263376621/4062c6077f77bd0ffc75b752946f7ce3-cover.jpg" />
        </head>
        <body>
          <img src="https://images.pixieset.com/263376621/a2e2a37692160fcf696945a4c1cc12d2-large.jpg" />
          <img src="//images.pixieset.com/263376621/a2e2a37692160fcf696945a4c1cc12d2-medium.jpg" />
          <img src="https://images.pixieset.com/263376621/3da9f093af89c76b23f81d19f58cf937-large.jpg" />
          <img src="https://images.pixieset.com/263376621/4062c6077f77bd0ffc75b752946f7ce3-touch.jpg" />
          <img src="https://assets.pixieset.com/images/site/image-protect.gif" />
        </body>
      </html>
    `;

    const extracted = extractPixiesetGallery(
      sampleHtml,
      "https://hephzibahphotography.pixieset.com/faceofpusag/"
    );
    expect(extracted.title).toBe("FACE OF PUSAG");
    expect(extracted.images).toHaveLength(3);
    expect(extracted.images[0]?.url).toContain("4062c6077f77bd0ffc75b752946f7ce3");
    expect(extracted.images[1]?.url).toContain("a2e2a37692160fcf696945a4c1cc12d2-large.jpg");
    expect(extracted.images[2]?.url).toContain("3da9f093af89c76b23f81d19f58cf937-large.jpg");
  });
});
