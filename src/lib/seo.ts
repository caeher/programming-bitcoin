import type { Locale } from "./locale";
import { DEFAULT_LOCALE, LOCALES } from "./locale";
import { chapterPath, homePath, practicePath } from "./routes";

export const SITE_URL = "https://atolc.github.io/programming-bitcoin";
export const SITE_NAME = "Programming Bitcoin";

export const LANDING_FAQ_KEYS = ["what", "book", "python", "languages"] as const;
export type LandingFaqKey = (typeof LANDING_FAQ_KEYS)[number];

export type FaqItem = {
  question: string;
  answer: string;
};

export type HreflangAlternate = {
  hreflang: string;
  href: string;
};

export function formatPageTitle(pageTitle: string): string {
  return `${pageTitle} — ${SITE_NAME}`;
}

export function buildAbsoluteUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalized}`;
}

export function truncateDescription(text: string, maxLength = 155): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) return cleaned;
  const slice = cleaned.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const base = lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
  return `${base}…`;
}

export function markdownExcerpt(markdown: string, maxLength = 155): string {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]+`/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/(?<!\\)\$[^$\n]+\$/g, " ")
    .replace(/^#+\s+.+$/gm, " ")
    .replace(/:::[\w-]+[\s\S]*?:::/g, " ")
    .replace(/!\[[^\]]*]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return truncateDescription(text, maxLength);
}

export function buildHomeAlternates(): HreflangAlternate[] {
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

export function buildChapterAlternates(
  fromLocale: Locale,
  chapterFolder: string,
  sectionSlug: string | undefined,
  resolve: (
    from: Locale,
    to: Locale,
    folder: string,
    section?: string,
  ) => { chapterSlug?: string; sectionSlug?: string },
): HreflangAlternate[] {
  const alternates: HreflangAlternate[] = LOCALES.map((locale) => {
    const resolved = resolve(fromLocale, locale, chapterFolder, sectionSlug);
    const path =
      resolved.chapterSlug != null
        ? chapterPath(locale, resolved.chapterSlug, resolved.sectionSlug)
        : homePath(locale);
    return { hreflang: locale, href: buildAbsoluteUrl(path) };
  });

  const defaultResolved = resolve(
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

export function buildPracticeAlternates(): HreflangAlternate[] {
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

export function buildPracticeChapterAlternates(
  fromLocale: Locale,
  chapterFolder: string,
  resolve: (
    from: Locale,
    to: Locale,
    folder: string,
  ) => { chapterSlug?: string },
): HreflangAlternate[] {
  const alternates: HreflangAlternate[] = LOCALES.map((locale) => {
    const resolved = resolve(fromLocale, locale, chapterFolder);
    const path = resolved.chapterSlug
      ? practicePath(locale, resolved.chapterSlug)
      : practicePath(locale);
    return { hreflang: locale, href: buildAbsoluteUrl(path) };
  });

  const defaultResolved = resolve(fromLocale, DEFAULT_LOCALE, chapterFolder);
  alternates.push({
    hreflang: "x-default",
    href: buildAbsoluteUrl(
      defaultResolved.chapterSlug
        ? practicePath(DEFAULT_LOCALE, defaultResolved.chapterSlug)
        : practicePath(DEFAULT_LOCALE),
    ),
  });

  return alternates;
}

export function buildWebSiteJsonLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: buildAbsoluteUrl(homePath(locale)),
    inLanguage: locale,
  };
}

export function buildLearningResourceJsonLd(options: {
  locale: Locale;
  name: string;
  description: string;
  url: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: options.name,
    description: options.description,
    url: options.url,
    inLanguage: options.locale,
    learningResourceType: "Study guide",
    isBasedOn: {
      "@type": "Book",
      name: "Programming Bitcoin: Learn How to Program Bitcoin from Scratch",
      author: {
        "@type": "Person",
        name: "Jimmy Song",
      },
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; url?: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    })),
  };
}

export function buildFaqPageJsonLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildChapterTitle(
  chapterTitle: string,
  sectionTitle?: string,
): string {
  if (sectionTitle) {
    return formatPageTitle(`${sectionTitle} · ${chapterTitle}`);
  }
  return formatPageTitle(chapterTitle);
}