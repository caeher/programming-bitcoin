import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import contentManifest from "../../src/data/content-manifest.json";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SITE_URL = "https://atolc.github.io/programming-bitcoin";

function chapterPath(locale: string, chapterId: string) {
  return `/${locale}/${chapterId}`;
}

function buildAbsoluteUrl(pathname: string) {
  return `${SITE_URL}${pathname}`;
}

describe("generate-seo", () => {
  it("exports sitemap and llms without exercise urls", () => {
    const distDir = join(projectRoot, "dist");
    mkdirSync(distDir, { recursive: true });
    writeFileSync(
      join(distDir, "index.html"),
      `<!doctype html><html lang="es"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width" /><title>x</title></head><body><div id="root"></div></body></html>`,
      "utf8",
    );

    const result = spawnSync("node", ["scripts/generate-seo.mjs"], {
      cwd: projectRoot,
      encoding: "utf8",
    });
    expect(result.status).toBe(0);

    const sitemap = readFileSync(join(distDir, "sitemap.xml"), "utf8");
    const robots = readFileSync(join(distDir, "robots.txt"), "utf8");
    const llms = readFileSync(join(distDir, "llms.txt"), "utf8");
    const chapter1 = contentManifest[0];

    expect(sitemap).toContain(
      buildAbsoluteUrl(chapterPath("es", chapter1.folders.es)),
    );
    expect(sitemap).toContain(
      buildAbsoluteUrl(chapterPath("en", chapter1.folders.en)),
    );
    expect(sitemap).not.toContain("ch01-book-1");
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
    expect(robots).toContain("GPTBot");
    expect(llms).toContain(chapter1.folders.es);
    expect(llms).not.toContain("ch01-book-1");

    const esChapterHtml = readFileSync(
      join(distDir, "es", chapter1.folders.es, "index.html"),
      "utf8",
    );
    expect(esChapterHtml).toContain('rel="canonical"');
    expect(esChapterHtml).toContain('hreflang="en"');

    rmSync(join(distDir, "es"), { recursive: true, force: true });
    rmSync(join(distDir, "en"), { recursive: true, force: true });
    rmSync(join(distDir, "sitemap.xml"), { force: true });
    rmSync(join(distDir, "robots.txt"), { force: true });
    rmSync(join(distDir, "llms.txt"), { force: true });
  });
});