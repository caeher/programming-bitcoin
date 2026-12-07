import { describe, expect, it } from "vitest";
import { resolveLocalizedPath } from "@/data/content-manifest";
import {
  SITE_URL,
  buildAbsoluteUrl,
  buildChapterAlternates,
  buildChapterTitle,
  buildHomeAlternates,
  markdownExcerpt,
  truncateDescription,
} from "@/lib/seo";

describe("seo helpers", () => {
  it("builds absolute urls from site root", () => {
    expect(buildAbsoluteUrl("/es/campos-finitos")).toBe(
      `${SITE_URL}/es/campos-finitos`,
    );
  });

  it("truncates long descriptions on word boundaries", () => {
    const long = "a".repeat(200);
    expect(truncateDescription(long, 50).length).toBeLessThanOrEqual(50);
  });

  it("strips markdown noise for excerpts", () => {
    const excerpt = markdownExcerpt(
      "# Title\n\n```py\nprint(1)\n```\n\nHello **world** with $x$ math.",
    );
    expect(excerpt).toContain("Hello");
    expect(excerpt).not.toContain("```");
    expect(excerpt).not.toContain("$x$");
  });

  it("formats chapter and section titles", () => {
    expect(buildChapterTitle("Campos finitos")).toContain("Campos finitos");
    expect(buildChapterTitle("Campos finitos", "Suma en Fp")).toContain("·");
  });

  it("includes hreflang pairs for home and chapters", () => {
    const home = buildHomeAlternates();
    expect(home.map((item) => item.hreflang).sort()).toEqual([
      "en",
      "es",
      "x-default",
    ]);

    const chapter = buildChapterAlternates(
      "es",
      "campos-finitos",
      undefined,
      resolveLocalizedPath,
    );
    expect(chapter.some((item) => item.href.includes("/en/finite-fields"))).toBe(
      true,
    );
    expect(chapter.some((item) => item.href.includes("/es/campos-finitos"))).toBe(
      true,
    );
  });
});