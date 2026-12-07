import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Home, BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppHeader } from "../components/AppHeader";
import { Button } from "@caeher/ui";
import { homePath } from "../lib/routes";
import { LocaleProvider } from "../context/LocaleContext";
import { parseLocale } from "../lib/locale";
import { DocumentMeta } from "../components/DocumentMeta";
import { formatPageTitle } from "../lib/seo";

function NotFoundContent({ locale }: { locale: ReturnType<typeof parseLocale> }) {
  const { t } = useTranslation();
  const location = useLocation();

  const homeHref = homePath(locale);

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <DocumentMeta
        locale={locale}
        title={formatPageTitle(t("notFound.title"))}
        description={t("notFound.description")}
        pathname={location.pathname}
        noindex
      />
      <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-primary/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-10%] right-[-10%] h-[50%] w-[50%] rounded-full bg-ring/10 blur-[120px]" />

      <AppHeader />

      <main className="relative z-10 flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 text-center">
        <div className="relative mb-2">
          <span className="select-none bg-gradient-to-br from-ring/20 to-ring/5 bg-clip-text text-[8rem] font-black leading-none text-transparent sm:text-[12rem]">
            404
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          {t("notFound.title")}
        </h1>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
          {t("notFound.description")}
        </p>

        <div className="mt-4 rounded-lg border border-border bg-muted/50 px-4 py-2">
          <code className="break-all font-mono text-sm text-muted-foreground">
            {location.pathname}
          </code>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to={homeHref}>
              <Home className="size-4" />
              {t("notFound.goHome")}
            </Link>
          </Button>

          <Button asChild variant="outline">
            <Link to={homeHref}>
              <BookOpen className="size-4" />
              {t("notFound.browseChapters")}
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="mt-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          {t("notFound.goBack")}
        </button>
      </main>
    </div>
  );
}

export function NotFoundPage() {
  const location = useLocation();
  const segments = location.pathname.split("/").filter(Boolean);
  const detectedLocale = parseLocale(segments[0]);

  return (
    <LocaleProvider locale={detectedLocale}>
      <NotFoundContent locale={detectedLocale} />
    </LocaleProvider>
  );
}