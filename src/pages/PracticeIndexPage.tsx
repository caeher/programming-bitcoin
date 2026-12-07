import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Code2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppHeader } from "../components/AppHeader";
import { getChapters } from "../data/chapters";
import {
  EXERCISES,
  getChapterExerciseIds,
  getExerciseCountsByChapter,
} from "../data/exercises";
import { useLocale } from "../context/LocaleContext";
import { getChapterPracticeStats } from "../lib/practiceProgress";
import { usePracticeProgress } from "../hooks/use-practice-progress";
import { practicePath } from "../lib/routes";
import { DocumentMeta } from "../components/DocumentMeta";
import {
  buildAbsoluteUrl,
  buildLearningResourceJsonLd,
  buildPracticeAlternates,
  formatPageTitle,
} from "../lib/seo";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Eyebrow,
  Progress,
  SectionHeading,
} from "@caeher/ui";

function preloadPyodide() {
  import("../lib/pyodide").then((m) => m.initPyodide()).catch(() => {});
}

export function PracticeIndexPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const practiceProgress = usePracticeProgress();
  const chapters = getChapters(locale);
  const counts = useMemo(() => getExerciseCountsByChapter(), []);
  const totalStats = getChapterPracticeStats(
    EXERCISES.map((exercise) => exercise.id),
    practiceProgress,
  );
  const totalProgress =
    totalStats.total > 0 ? (totalStats.passed / totalStats.total) * 100 : 0;

  const practiceRoute = practicePath(locale);
  const description = t("practice.subtitle");
  const title = formatPageTitle(t("practice.title"));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DocumentMeta
        locale={locale}
        title={title}
        description={description}
        pathname={practiceRoute}
        alternates={buildPracticeAlternates()}
        jsonLd={buildLearningResourceJsonLd({
          locale,
          name: title,
          description,
          url: buildAbsoluteUrl(practiceRoute),
        })}
      />
      <AppHeader />
      <main className="mx-auto max-w-8xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-10 max-w-3xl">
          <div className="mb-3 flex items-center gap-2">
            <Code2 className="size-6 text-ring" />
            <Eyebrow dot>{t("practice.badge")}</Eyebrow>
          </div>
          <SectionHeading title={t("practice.title")} />
          <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
            {t("practice.subtitle")}
          </p>
        </div>

        <Card className="mb-8 border-ring/20 bg-gradient-to-br from-card to-accent/20">
          <CardContent className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <span className="font-semibold">{t("practice.totalProgress")}</span>
                <span className="text-sm text-muted-foreground">
                  {t("exercise.progressCount", {
                    passed: totalStats.passed,
                    total: totalStats.total,
                  })}
                </span>
              </div>
              <Progress value={totalProgress} />
            </div>
            <span className="text-2xl font-bold tabular-nums text-ring">
              {Math.round(totalProgress)}%
            </span>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {chapters.map((chapter) => {
            const exerciseIds = getChapterExerciseIds(chapter.number);
            const count = counts[chapter.number] ?? exerciseIds.length;
            const stats = getChapterPracticeStats(exerciseIds, practiceProgress);
            const progress =
              stats.total > 0 ? (stats.passed / stats.total) * 100 : 0;

            return (
              <Card
                key={chapter.id}
                className="group transition-colors hover:border-ring/40"
                onMouseEnter={preloadPyodide}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="secondary">
                      {t("chapter.chapterShort")} {chapter.number}
                    </Badge>
                    {stats.passed === stats.total && stats.total > 0 ? (
                      <CheckCircle2 className="size-5 shrink-0 text-success" />
                    ) : null}
                  </div>
                  <CardTitle className="text-lg leading-snug">{chapter.title}</CardTitle>
                  <CardDescription>
                    {t("practice.exerciseCount", { count })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {stats.total > 0 ? (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{t("exercise.progress")}</span>
                        <span>
                          {t("exercise.progressCount", {
                            passed: stats.passed,
                            total: stats.total,
                          })}
                        </span>
                      </div>
                      <Progress value={progress} />
                    </div>
                  ) : null}
                  <Link
                    to={practicePath(locale, chapter.folder)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-ring hover:underline"
                  >
                    {t("practice.openChapter")}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}