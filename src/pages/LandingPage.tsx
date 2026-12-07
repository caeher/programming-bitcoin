import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Code2 } from "lucide-react";
import { useTranslation, Trans } from "react-i18next";
import { AppHeader } from "../components/AppHeader";
import { getChapters, SANDBOX_CHAPTER_NUMBERS } from "../data/chapters";
import { getChapterExerciseIds } from "../data/exercises";
import { useLocale } from "../context/LocaleContext";
import { getReadChapters } from "../lib/readProgress";
import { getChapterPracticeStats } from "../lib/practiceProgress";
import { useProgressRevision } from "../hooks/useProgressRevision";
import { usePracticeProgress } from "../hooks/use-practice-progress";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CodeWindow,
  Eyebrow,
  Progress,
  Reveal,
  SectionHeading,
  Stagger,
} from "@caeher/ui";

function preloadPyodide() {
  import("../lib/pyodide").then((m) => m.initPyodide()).catch(() => {});
}

export function LandingPage() {
  const { t } = useTranslation();
  const { locale, chapterPath, practicePath } = useLocale();
  const chapters = getChapters(locale);
  const progressRevision = useProgressRevision();
  const readChapters = useMemo(() => getReadChapters(), [progressRevision]);
  const practiceProgress = usePracticeProgress();
  const firstChapter = chapters[0];

  return (
    <div className="landing-page min-h-screen relative overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute top-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-primary/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-ring/10 blur-[120px]" />

      <AppHeader />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="landing-hero mx-auto mb-16 grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
          <Reveal className="text-center lg:text-left">
            <Eyebrow dot className="justify-center lg:justify-start">
              {t("header.subtitle")}
            </Eyebrow>
            <h1 className="mt-5 text-5xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl lg:text-7xl">
              Programming<br /><span className="landing-title-accent">Bitcoin.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl lg:mx-0">
              {t("landing.hero")}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              {firstChapter ? (
                <Button asChild size="lg">
                  <Link to={chapterPath(firstChapter.folder)}>
                    {t("landing.cta")}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              ) : null}
              <Button asChild size="lg" variant="outline">
                <a href="#chapters">{t("landing.chaptersTitle")} <ArrowRight className="size-4" /></a>
              </Button>
            </div>
            <div className="landing-facts mt-8 flex flex-wrap justify-center gap-4 text-xs text-muted-foreground lg:justify-start">
              <span>{t("landing.chaptersCount", { count: chapters.length })}</span>
              <span>Python 3</span>
              <span>{t("landing.sandbox")}</span>
            </div>
          </Reveal>

          <Reveal variant="fade" delay={120} className="landing-code min-w-0">
            <CodeWindow
              title="notebook.py"
              files={["notebook.py", "ecc.py"]}
              lines={[
                "# Programming Bitcoin",
                "from ecc import PrivateKey",
                "",
                "secret = b'hello bitcoin'",
                "pk = PrivateKey(int.from_bytes(secret, 'big'))",
                "print(pk.point.sec())",
              ]}
              statusLeft="Python 3"
              statusRight={t("landing.sandbox")}
              caret
            />
          </Reveal>
        </div>

        <section className="mb-16">
          <Card className="overflow-hidden border-ring/30 bg-gradient-to-br from-card to-accent/30">
            <CardContent className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2 text-ring">
                  <Code2 className="size-5" />
                  <Badge variant="gold">{t("practice.badge")}</Badge>
                </div>
                <h3 className="text-2xl font-bold tracking-tight">
                  {t("landing.practiceTitle")}
                </h3>
                <p className="leading-relaxed text-muted-foreground">
                  {t("landing.practiceDescription")}
                </p>
              </div>
              <Button asChild size="lg">
                <Link to={practicePath()} onMouseEnter={preloadPyodide}>
                  {t("landing.openPractice")}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </section>

        <section id="chapters" className="scroll-mt-24">
          <SectionHeading
            className="mb-8"
            eyebrow={t("landing.chaptersCount", { count: chapters.length })}
            title={t("landing.chaptersTitle")}
          />

          <Stagger className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" step={60}>
            {chapters.map((chapter) => {
              const isRead = readChapters.has(String(chapter.number));
              const hasSandbox = SANDBOX_CHAPTER_NUMBERS.has(chapter.number);
              const exerciseStats = getChapterPracticeStats(
                getChapterExerciseIds(chapter.number),
                practiceProgress,
              );
              const exerciseProgress =
                exerciseStats.total > 0
                  ? (exerciseStats.passed / exerciseStats.total) * 100
                  : 0;

              return (
                <Link
                  key={chapter.id}
                  to={chapterPath(chapter.folder)}
                  onMouseEnter={hasSandbox ? preloadPyodide : undefined}
                  className="landing-chapter group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <Card className="h-full bg-card/80 backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-1 hover:border-ring/40 hover:shadow-lg">
                    <CardHeader className="gap-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm transition-transform duration-300 group-hover:scale-105">
                          {chapter.number}
                        </span>
                        {isRead ? (
                          <Badge variant="gold" className="gap-1 uppercase tracking-wider">
                            <CheckCircle2 className="size-3" />
                            {t("landing.read")}
                          </Badge>
                        ) : null}
                      </div>
                      <CardTitle className="text-lg leading-snug transition-colors group-hover:text-ring">
                        {chapter.title}
                      </CardTitle>
                      {hasSandbox ? (
                        <CardDescription className="flex items-center gap-1.5">
                          <span className="size-1.5 animate-pulse rounded-full bg-success" />
                          {t("landing.sandbox")}
                        </CardDescription>
                      ) : null}
                    </CardHeader>
                    <CardContent className="space-y-3 pt-0">
                      {exerciseStats.total > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex justify-between gap-2 text-xs text-muted-foreground">
                            <span>{t("exercise.progress")}</span>
                            <span>
                              {t("exercise.progressCount", {
                                passed: exerciseStats.passed,
                                total: exerciseStats.total,
                              })}
                            </span>
                          </div>
                          <Progress value={exerciseProgress} className="h-1" />
                        </div>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-ring transition-all duration-300 group-hover:translate-x-1">
                        {t("landing.readChapter")}{" "}
                        <ArrowRight className="size-3.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </Stagger>
        </section>

        <footer className="mt-24 border-t border-border pt-8 text-center">
          <p className="text-sm text-muted-foreground">
            <Trans
              i18nKey="landing.footer"
              components={{ em: <em className="text-foreground/80" /> }}
            />
          </p>
        </footer>
      </main>
    </div>
  );
}