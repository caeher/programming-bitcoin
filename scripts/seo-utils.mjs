export const SITE_URL = "https://atolc.github.io/programming-bitcoin";
export const SITE_NAME = "Programming Bitcoin";
export const LOCALES = ["es", "en"];
export const DEFAULT_LOCALE = "es";

export const PRACTICE_SEGMENTS = {
  en: "practice",
  es: "practica",
};

export function homePath(locale) {
  return `/${locale}`;
}

export function chapterPath(locale, chapterId, sectionId) {
  return sectionId
    ? `/${locale}/${chapterId}/${sectionId}`
    : `/${locale}/${chapterId}`;
}

export function practicePath(locale, chapterSlug) {
  const base = `/${locale}/${PRACTICE_SEGMENTS[locale]}`;
  return chapterSlug ? `${base}/${chapterSlug}` : base;
}

export function buildAbsoluteUrl(pathname) {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalized}`;
}

export function formatPageTitle(pageTitle) {
  return `${pageTitle} — ${SITE_NAME}`;
}

export function truncateDescription(text, maxLength = 155) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  const slice = cleaned.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const base = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${base}…`;
}

export function markdownExcerpt(markdown, maxLength = 155) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]+`/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$[^$\n]+\$/g, " ")
    .replace(/^#+\s+.+$/gm, " ")
    .replace(/:::[\w-]+[\s\S]*?:::/g, " ")
    .replace(/!\[[^\]]*]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return truncateDescription(text, maxLength);
}

export function stripChapterPrefix(text) {
  return text
    .replace(/^Cap(?:i|\u00ed)tulo\s+\d+:\s*/i, "")
    .replace(/^Chapter\s+\d+:\s*/i, "");
}

export function stripSectionPrefix(text) {
  return text
    .replace(/^Secci(?:o|\u00f3)n\s+\d+:\s*/i, "")
    .replace(/^Section\s+\d+:\s*/i, "");
}

export function chapterTitleFromMarkdown(content, fallback = "") {
  const heading = content.match(/^#\s+(.+)$/m)?.[1];
  return heading ? stripChapterPrefix(heading) : fallback;
}

export function sectionTitleFromMarkdown(content, fallback = "") {
  const heading = content.match(/^##\s+(.+)$/m)?.[1]?.trim();
  return heading ? stripSectionPrefix(heading) : fallback;
}

export function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function resolveLocalizedPath(
  manifest,
  fromLocale,
  toLocale,
  chapterFolder,
  sectionSlug,
) {
  const chapter = manifest.find(
    (entry) => entry.folders[fromLocale] === chapterFolder,
  );
  if (!chapter) {
    return { chapterSlug: undefined, sectionSlug: undefined };
  }

  const targetChapterSlug = chapter.folders[toLocale];
  if (!sectionSlug) {
    return { chapterSlug: targetChapterSlug, sectionSlug: undefined };
  }

  const sectionKey = Object.entries(chapter.sections).find(
    ([, slugs]) => slugs[fromLocale] === sectionSlug,
  )?.[0];
  const targetSectionSlug = sectionKey
    ? chapter.sections[sectionKey]?.[toLocale]
    : undefined;

  return {
    chapterSlug: targetChapterSlug,
    sectionSlug: targetSectionSlug,
  };
}

export function buildChapterAlternates(
  manifest,
  fromLocale,
  chapterFolder,
  sectionSlug,
) {
  const alternates = LOCALES.map((locale) => {
    const resolved = resolveLocalizedPath(
      manifest,
      fromLocale,
      locale,
      chapterFolder,
      sectionSlug,
    );
    const path =
      resolved.chapterSlug != null
        ? chapterPath(locale, resolved.chapterSlug, resolved.sectionSlug)
        : homePath(locale);
    return { hreflang: locale, href: buildAbsoluteUrl(path) };
  });

  const defaultResolved = resolveLocalizedPath(
    manifest,
    fromLocale,
    DEFAULT_LOCALE,
    chapterFolder,
    sectionSlug,
  );
  const defaultPath =
    defaultResolved.chapterSlug != null
      ? chapterPath(
          DEFAULT_LOCALE,
          defaultResolved.chapterSlug,
          defaultResolved.sectionSlug,
        )
      : homePath(DEFAULT_LOCALE);

  alternates.push({
    hreflang: "x-default",
    href: buildAbsoluteUrl(defaultPath),
  });

  return alternates;
}

export function buildHeadTags({
  lang,
  title,
  description,
  canonicalPath,
  alternates = [],
  jsonLd,
  noindex = false,
}) {
  const canonical = buildAbsoluteUrl(canonicalPath);
  const robots = noindex ? "noindex, follow" : "index, follow";
  const ogLocale = lang === "es" ? "es_ES" : "en_US";

  const lines = [
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    ...alternates.map(
      (alt) =>
        `<link rel="alternate" hreflang="${escapeHtml(alt.hreflang)}" href="${escapeHtml(alt.href)}" />`,
    ),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:locale" content="${ogLocale}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
  ];

  if (jsonLd) {
    lines.push(
      `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    );
  }

  return { title, canonical, headInner: lines.join("\n    ") };
}

export function applySeoToHtml(html, { lang, title, headInner }) {
  let result = html.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`);
  result = result.replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`);

  result = result.replace(
    /<meta name="description"[\s\S]*?<\/meta>\s*/g,
    "",
  );
  result = result.replace(/<meta name="robots"[\s\S]*?<\/meta>\s*/g, "");
  result = result.replace(/<link rel="canonical"[\s\S]*?>\s*/g, "");
  result = result.replace(/<link rel="alternate" hreflang[\s\S]*?>\s*/g, "");
  result = result.replace(/<meta property="og:[^"]+"[\s\S]*?<\/meta>\s*/g, "");
  result = result.replace(/<meta name="twitter:[^"]+"[\s\S]*?<\/meta>\s*/g, "");
  result = result.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g,
    "",
  );

  return result.replace(
    /<meta name="viewport"[^>]*>/,
    (match) => `${match}\n    ${headInner}`,
  );
}