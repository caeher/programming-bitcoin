import { useEffect } from "react";
import type { Locale } from "@/lib/locale";
import {
  type HreflangAlternate,
  SITE_NAME,
  buildAbsoluteUrl,
} from "@/lib/seo";

const JSON_LD_ID = "document-jsonld";

function upsertMeta(
  attribute: "name" | "property",
  key: string,
  content: string,
) {
  let element = document.head.querySelector(
    `meta[${attribute}="${key}"]`,
  ) as HTMLMetaElement | null;
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

function upsertCanonical(href: string) {
  let element = document.head.querySelector(
    'link[rel="canonical"]',
  ) as HTMLLinkElement | null;
  if (!element) {
    element = document.createElement("link");
    element.rel = "canonical";
    document.head.appendChild(element);
  }
  element.href = href;
}

function setHreflangAlternates(alternates: HreflangAlternate[]) {
  document
    .querySelectorAll('link[rel="alternate"][hreflang]')
    .forEach((node) => node.remove());

  for (const alternate of alternates) {
    const link = document.createElement("link");
    link.rel = "alternate";
    link.hreflang = alternate.hreflang;
    link.href = alternate.href;
    document.head.appendChild(link);
  }
}

function setJsonLd(data: Record<string, unknown> | Record<string, unknown>[]) {
  let script = document.getElementById(JSON_LD_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.id = JSON_LD_ID;
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export type DocumentMetaProps = {
  locale: Locale;
  title: string;
  description: string;
  pathname: string;
  alternates?: HreflangAlternate[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  noindex?: boolean;
};

export function DocumentMeta({
  locale,
  title,
  description,
  pathname,
  alternates = [],
  jsonLd,
  noindex = false,
}: DocumentMetaProps) {
  const canonical = buildAbsoluteUrl(pathname);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = title;

    upsertMeta("name", "description", description);
    upsertCanonical(canonical);

    upsertMeta("name", "robots", noindex ? "noindex, follow" : "index, follow");

    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonical);
    upsertMeta("property", "og:locale", locale === "es" ? "es_ES" : "en_US");

    upsertMeta("name", "twitter:card", "summary");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);

    if (alternates.length > 0) {
      setHreflangAlternates(alternates);
    }

    if (jsonLd) {
      setJsonLd(jsonLd);
    }
  }, [
    alternates,
    canonical,
    description,
    jsonLd,
    locale,
    noindex,
    pathname,
    title,
  ]);

  return null;
}