import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, CheckCircle2 } from "lucide-react";
import { useTranslation, Trans } from "react-i18next";
import { Button, CodeWindow, Progress, Reveal } from "@caeher/ui";
import { AppHeader } from "../components/AppHeader";
import { BlockMiner } from "../components/landing/BlockMiner";
import { HeroGrid } from "../components/landing/HeroGrid";
import { HeroVisual } from "../components/landing/HeroVisual";
import {
  getChapters,
  SANDBOX_CHAPTER_NUMBERS,
  type Chapter,
} from "../data/chapters";
import { getChapterExerciseIds } from "../data/exercises";
import { useLocale } from "../context/LocaleContext";
import { getReadChapters } from "../lib/readProgress";
import { getChapterPracticeStats } from "../lib/practiceProgress";
import { useProgressRevision } from "../hooks/useProgressRevision";
import { usePracticeProgress } from "../hooks/use-practice-progress";
import { DocumentMeta } from "../components/DocumentMeta";
import {
  LANDING_FAQ_KEYS,
  buildAbsoluteUrl,
  buildFaqPageJsonLd,
  buildHomeAlternates,
  buildLearningResourceJsonLd,
  buildWebSiteJsonLd,
  formatPageTitle,
} from "../lib/seo";
import { homePath } from "../lib/routes";

const PHASES = [
  { key: "foundations", from: 1, to: 4 },
  { key: "transactions", from: 5, to: 8 },
  { key: "network", from: 9, to: 12 },
  { key: "beyond", from: 13, to: Infinity },
] as const;

const SECTION = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const HEADING = "landing-pixel text-3xl leading-tight text-balance sm:text-4xl";

function preloadPyodide() {
  import("../lib/pyodide").then((m) => m.initPyodide()).catch(() => {});
}

type ChapterRowProps = {
  chapter: Chapter;
  isRead: boolean;
  passed: number;
  total: number;
};

function ChapterRow({ chapter, isRead, passed, total }: ChapterRowProps) {
  const { t } = useTranslation();
  const { chapterPath } = useLocale();

  return (
    <Link
      to={chapterPath(chapter.folder)}
      onMouseEnter={
        SANDBOX_CHAPTER_NUMBERS.has(chapter.number) ? preloadPyodide : undefined
      }
      data-read={isRead}
      className="landing-chapter"
    >
      <span className="landing-chapter-number landing-pixel">{chapter.number}</span>
      <span className="min-w-0">
        <span className="block text-lg font-semibold leading-snug">
          {chapter.title}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {isRead ? (
            <span className="inline-flex items-center gap-1.5 text-(--btc)">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              {t("landing.read")}
            </span>
          ) : null}
          {total > 0 ? (
            <span className="inline-flex items-center gap-3">
              {t("landing.exercises", { passed, total })}
              {passed > 0 ? (
                <Progress
                  value={(passed / total) * 100}
                  className="h-1 w-20"
                  aria-label={t("exercise.progress")}
                />
              ) : null}
            </span>
          ) : null}
        </span>
      </span>
      <ArrowRight
        className="landing-chapter-arrow size-5 text-muted-foreground"
        aria-hidden="true"
      />
    </Link>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const { locale, chapterPath, practicePath } = useLocale();
  const chapters = getChapters(locale);
  const progressRevision = useProgressRevision();
  const readChapters = useMemo(() => getReadChapters(), [progressRevision]);
  const practiceProgress = usePracticeProgress();
  const isRead = (chapter: Chapter) => readChapters.has(String(chapter.number));
  // Returning readers resume at the first chapter they have not finished.
  const nextChapter = chapters.find((chapter) => !isRead(chapter)) ?? chapters[0];

  const heroDescription = t("landing.hero");
  const faqItems = useMemo(
    () =>
      LANDING_FAQ_KEYS.map((key) => ({
        question: t(`landing.faq.items.${key}.q`),
        answer: t(`landing.faq.items.${key}.a`),
      })),
    [t],
  );
  const homeRoute = homePath(locale);
  const documentTitle = formatPageTitle(
    locale === "es" ? "Guía de estudio" : "Study guide",
  );

  return (
    <div className="landing-page min-h-screen bg-background text-foreground">
      <DocumentMeta
        locale={locale}
        title={documentTitle}
        description={heroDescription}
        pathname={homeRoute}
        alternates={buildHomeAlternates()}
        jsonLd={[
          buildWebSiteJsonLd(locale),
          buildLearningResourceJsonLd({
            locale,
            name: documentTitle,
            description: heroDescription,
            url: buildAbsoluteUrl(homeRoute),
          }),
          buildFaqPageJsonLd(faqItems),
        ]}
      />
      <AppHeader />

      <main>
        <section className="relative overflow-hidden border-b border-border">
          <HeroGrid />
          <div
            className={`${SECTION} relative grid gap-10 py-10 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-2 lg:items-center lg:gap-12`}
          >
            <div className="min-w-0">
              <h1 className="landing-title landing-pixel">
                Programming{" "}
                <span className="landing-glitch text-(--btc)" data-text="Bitcoin">
                  Bitcoin
                </span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
                {t("landing.hero")}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {nextChapter ? (
                  <Button asChild size="lg" className="landing-cta">
                    <Link to={chapterPath(nextChapter.folder)}>
                      {nextChapter.number === 1
                        ? t("landing.cta")
                        : t("landing.resume", { number: nextChapter.number })}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
                <Button asChild size="lg" variant="outline" className="rounded-none">
                  <a href="#chapters">
                    {t("landing.chaptersTitle")}
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </div>
            <HeroVisual chapters={chapters} />
          </div>
        </section>

        <section className={`${SECTION} py-20 sm:py-28`}>
          <div className="mb-10 max-w-2xl">
            <h2 className={HEADING}>{t("landing.mining.title")}</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              {t("landing.mining.description")}
            </p>
          </div>
          <BlockMiner />
        </section>

        <section id="chapters" className="scroll-mt-16 border-t border-border">
          <div className={`${SECTION} py-20 sm:py-28`}>
            <h2 className={HEADING}>{t("landing.chaptersTitle")}</h2>
            <div className="mt-12 space-y-16">
              {PHASES.map((phase) => (
                <div
                  key={phase.key}
                  className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-12"
                >
                  <div className="self-start lg:sticky lg:top-24">
                    <h3 className="text-xl font-semibold">
                      {t(`landing.phases.${phase.key}.title`)}
                    </h3>
                    <p className="mt-2 max-w-xs leading-relaxed text-muted-foreground">
                      {t(`landing.phases.${phase.key}.description`)}
                    </p>
                  </div>
                  <div className="border-b border-border">
                    {chapters
                      .filter(({ number }) => number >= phase.from && number <= phase.to)
                      .map((chapter) => {
                        const { passed, total } = getChapterPracticeStats(
                          getChapterExerciseIds(chapter.number),
                          practiceProgress,
                        );
                        return (
                          <ChapterRow
                            key={chapter.id}
                            chapter={chapter}
                            isRead={isRead(chapter)}
                            passed={passed}
                            total={total}
                          />
                        );
                      })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div
            className={`${SECTION} grid gap-10 py-20 lg:grid-cols-2 lg:items-center lg:gap-16`}
          >
            <div>
              <h2 className={HEADING}>{t("landing.practiceTitle")}</h2>
              <p className="mt-4 max-w-lg leading-relaxed text-muted-foreground">
                {t("landing.practiceDescription")}
              </p>
              <Button asChild size="lg" className="landing-cta mt-8">
                <Link to={practicePath()} onMouseEnter={preloadPyodide}>
                  {t("landing.openPractice")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <Reveal variant="fade" className="min-w-0">
              <CodeWindow
                title="notebook.py"
                files={["notebook.py", "ecc.py"]}
                lines={[
                  "from ecc import PrivateKey",
                  "",
                  "secret = int.from_bytes(b'bitcoin', 'big')",
                  "pk = PrivateKey(secret)",
                  "print(pk.point.sec())",
                ]}
                statusLeft="Python 3"
                statusRight="UTF-8"
                caret
              />
            </Reveal>
          </div>
        </section>

        <section
          id="faq"
          className="border-t border-border scroll-mt-16"
          aria-labelledby="landing-faq-title"
        >
          <div className={`${SECTION} py-20 sm:py-28`}>
            <h2 id="landing-faq-title" className={HEADING}>
              {t("landing.faq.title")}
            </h2>
            <dl className="mt-10 max-w-3xl space-y-8">
              {faqItems.map((item) => (
                <div key={item.question}>
                  <dt className="text-lg font-semibold text-foreground">
                    {item.question}
                  </dt>
                  <dd className="mt-2 leading-relaxed text-muted-foreground">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <p className={`${SECTION} py-8 text-sm text-muted-foreground`}>
          <Trans
            i18nKey="landing.footer"
            components={{ em: <em className="text-foreground/80" /> }}
          />
        </p>
      </footer>
    </div>
  );
}
