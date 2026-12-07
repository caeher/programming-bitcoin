import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { CHAPTER_MANIFEST } from "./content-manifest.mjs";
import {
  DEFAULT_LOCALE,
  LOCALES,
  SITE_NAME,
  SITE_URL,
  applySeoToHtml,
  buildAbsoluteUrl,
  buildChapterAlternates,
  buildHeadTags,
  chapterPath,
  chapterTitleFromMarkdown,
  formatPageTitle,
  homePath,
  markdownExcerpt,
  practicePath,
  sectionTitleFromMarkdown,
} from "./seo-utils.mjs";

const DIST = "dist";
const LAST_MOD = new Date().toISOString().slice(0, 10);

const ui = {
  es: JSON.parse(await readFile("src/locales/es/ui.json", "utf8")),
  en: JSON.parse(await readFile("src/locales/en/ui.json", "utf8")),
};

async function readMarkdown(relativePath) {
  try {
    return await readFile(relativePath, "utf8");
  } catch {
    return "";
  }
}

function homeAlternates() {
  return [
    ...LOCALES.map((locale) => ({
      hreflang: locale,
      href: buildAbsoluteUrl(homePath(locale)),
    })),
    {
      hreflang: "x-default",
      href: buildAbsoluteUrl(homePath(DEFAULT_LOCALE)),
    },
  ];
}

function practiceAlternates() {
  return [
    ...LOCALES.map((locale) => ({
      hreflang: locale,
      href: buildAbsoluteUrl(practicePath(locale)),
    })),
    {
      hreflang: "x-default",
      href: buildAbsoluteUrl(practicePath(DEFAULT_LOCALE)),
    },
  ];
}

function practiceChapterAlternates(fromLocale, chapterFolder) {
  return LOCALES.map((locale) => {
    const chapter = CHAPTER_MANIFEST.find(
      (entry) => entry.folders[fromLocale] === chapterFolder,
    );
    const slug = chapter?.folders[locale];
    return {
      hreflang: locale,
      href: buildAbsoluteUrl(
        slug ? practicePath(locale, slug) : practicePath(locale),
      ),
    };
  }).concat({
    hreflang: "x-default",
    href: buildAbsoluteUrl(
      practicePath(
        DEFAULT_LOCALE,
        CHAPTER_MANIFEST.find((entry) => entry.folders[fromLocale] === chapterFolder)
          ?.folders[DEFAULT_LOCALE],
      ),
    ),
  });
}

function learningResourceJsonLd({ locale, name, description, url }) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name,
    description,
    url,
    inLanguage: locale,
    learningResourceType: "Study guide",
    isBasedOn: {
      "@type": "Book",
      name: "Programming Bitcoin: Learn How to Program Bitcoin from Scratch",
      author: { "@type": "Person", name: "Jimmy Song" },
    },
  };
}

/** @type {Array<{ pathname: string, lang: string, title: string, description: string, alternates: ReturnType<typeof homeAlternates>, jsonLd?: unknown, llmsLine?: string }>} */
const pages = [];

for (const locale of LOCALES) {
  const homeRoute = homePath(locale);
  const homeTitle = formatPageTitle(
    locale === "es" ? "Guía de estudio" : "Study guide",
  );
  const homeDescription = ui[locale].landing.hero;

  pages.push({
    pathname: homeRoute,
    lang: locale,
    title: homeTitle,
    description: homeDescription,
    alternates: homeAlternates(),
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: buildAbsoluteUrl(homeRoute),
        inLanguage: locale,
      },
      learningResourceJsonLd({
        locale,
        name: homeTitle,
        description: homeDescription,
        url: buildAbsoluteUrl(homeRoute),
      }),
    ],
    llmsLine: `- [${locale === "es" ? "Inicio (ES)" : "Home (EN)"}](${buildAbsoluteUrl(homeRoute)}): ${homeDescription}`,
  });

  const practiceRoute = practicePath(locale);
  const practiceTitle = formatPageTitle(ui[locale].practice.title);
  const practiceDescription = ui[locale].practice.subtitle;

  pages.push({
    pathname: practiceRoute,
    lang: locale,
    title: practiceTitle,
    description: practiceDescription,
    alternates: practiceAlternates(),
    jsonLd: learningResourceJsonLd({
      locale,
      name: practiceTitle,
      description: practiceDescription,
      url: buildAbsoluteUrl(practiceRoute),
    }),
    llmsLine: `- [${ui[locale].practice.title} (${locale.toUpperCase()})](${buildAbsoluteUrl(practiceRoute)}): ${practiceDescription}`,
  });
}

for (const chapter of CHAPTER_MANIFEST) {
  for (const locale of LOCALES) {
    const folder = chapter.folders[locale];
    const indexPath = join("docs", locale, folder, "index.md");
    const indexContent = await readMarkdown(indexPath);
    const chapterTitle = chapterTitleFromMarkdown(indexContent, folder);
    const chapterDescription = markdownExcerpt(indexContent);
    const chapterRoute = chapterPath(locale, folder);

    pages.push({
      pathname: chapterRoute,
      lang: locale,
      title: formatPageTitle(chapterTitle),
      description: chapterDescription,
      alternates: buildChapterAlternates(CHAPTER_MANIFEST, locale, folder),
      jsonLd: learningResourceJsonLd({
        locale,
        name: formatPageTitle(chapterTitle),
        description: chapterDescription,
        url: buildAbsoluteUrl(chapterRoute),
      }),
      llmsLine: `- [${locale === "es" ? "Cap." : "Ch."} ${chapter.number} ${chapterTitle} (${locale})](${buildAbsoluteUrl(chapterRoute)})`,
    });

    for (const slugs of Object.values(chapter.sections)) {
      const sectionSlug = slugs[locale];
      const sectionPath = join(
        "docs",
        locale,
        folder,
        "sections",
        `${sectionSlug}.md`,
      );
      const sectionContent = await readMarkdown(sectionPath);
      const sectionTitle = sectionTitleFromMarkdown(sectionContent, sectionSlug);
      const sectionDescription = markdownExcerpt(sectionContent);
      const sectionRoute = chapterPath(locale, folder, sectionSlug);

      pages.push({
        pathname: sectionRoute,
        lang: locale,
        title: formatPageTitle(`${sectionTitle} · ${chapterTitle}`),
        description: sectionDescription,
        alternates: buildChapterAlternates(
          CHAPTER_MANIFEST,
          locale,
          folder,
          sectionSlug,
        ),
        jsonLd: learningResourceJsonLd({
          locale,
          name: formatPageTitle(`${sectionTitle} · ${chapterTitle}`),
          description: sectionDescription,
          url: buildAbsoluteUrl(sectionRoute),
        }),
        llmsLine: `  - [${sectionTitle}](${buildAbsoluteUrl(sectionRoute)})`,
      });
    }

    const practiceChapterRoute = practicePath(locale, folder);
    const practiceChapterTitle = formatPageTitle(
      `${ui[locale].practice.title}: ${locale === "es" ? "Cap." : "Ch."} ${chapter.number} — ${chapterTitle}`,
    );

    pages.push({
      pathname: practiceChapterRoute,
      lang: locale,
      title: practiceChapterTitle,
      description: ui[locale].practice.subtitle,
      alternates: practiceChapterAlternates(locale, folder),
      jsonLd: learningResourceJsonLd({
        locale,
        name: practiceChapterTitle,
        description: ui[locale].practice.subtitle,
        url: buildAbsoluteUrl(practiceChapterRoute),
      }),
    });
  }
}

const templateHtml = await readFile(join(DIST, "index.html"), "utf8");
const sitemapUrls = [];

for (const page of pages) {
  const { title, headInner } = buildHeadTags({
    lang: page.lang,
    title: page.title,
    description: page.description,
    canonicalPath: page.pathname,
    alternates: page.alternates,
    jsonLd: page.jsonLd,
  });

  const html = applySeoToHtml(templateHtml, {
    lang: page.lang,
    title,
    headInner,
  });

  const outputPath = join(DIST, page.pathname.replace(/^\//, ""), "index.html");
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, html, "utf8");

  sitemapUrls.push({
    loc: buildAbsoluteUrl(page.pathname),
    lastmod: LAST_MOD,
  });
}

const defaultHome = pages.find(
  (page) => page.pathname === homePath(DEFAULT_LOCALE),
);
if (defaultHome) {
  const { title, headInner } = buildHeadTags({
    lang: defaultHome.lang,
    title: defaultHome.title,
    description: defaultHome.description,
    canonicalPath: defaultHome.pathname,
    alternates: defaultHome.alternates,
    jsonLd: defaultHome.jsonLd,
  });
  await writeFile(
    join(DIST, "index.html"),
    applySeoToHtml(templateHtml, { lang: defaultHome.lang, title, headInner }),
    "utf8",
  );
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (entry) => `  <url>
    <loc>${entry.loc}</loc>
    <lastmod>${entry.lastmod}</lastmod>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

await writeFile(join(DIST, "sitemap.xml"), sitemap, "utf8");

const robots = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: anthropic-ai
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

await writeFile(join(DIST, "robots.txt"), robots, "utf8");

const llmsLines = pages
  .filter((page) => page.llmsLine)
  .map((page) => page.llmsLine);

const llmsTxt = `# ${SITE_NAME}

> Interactive study guide for Jimmy Song's Programming Bitcoin (Spanish and English): chapter summaries, in-browser Python, and practice exercises. This site does not reproduce the full book.

${SITE_URL}

## Home & practice

${llmsLines.filter((line) => line.startsWith("- [")).join("\n")}

## Chapters & sections

${llmsLines.filter((line) => line.startsWith("- [Cap.") || line.startsWith("- [Ch.") || line.startsWith("  -")).join("\n")}
`;

await writeFile(join(DIST, "llms.txt"), llmsTxt, "utf8");

console.log(
  `SEO artifacts generated: ${pages.length} HTML shells, sitemap.xml, robots.txt, llms.txt`,
);