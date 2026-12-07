import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppHeader } from "../components/AppHeader";
import { getChapters } from "../data/chapters";
import {
  getExercisesByChapter,
  getLocalizedExerciseContent,
  type ExerciseKind,
} from "../data/exercises";
import { findChapterByFolder } from "../data/content-manifest";
import { useLocale } from "../context/LocaleContext";
import { usePracticeProgress } from "../hooks/use-practice-progress";
import { practicePath } from "../lib/routes";
import {
  Badge,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
} from "@caeher/ui";
import { cn } from "@/lib/utils";
import { DocumentMeta } from "@/components/DocumentMeta";
import { resolveLocalizedPath } from "@/data/content-manifest";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildLearningResourceJsonLd,
  buildPracticeChapterAlternates,
  formatPageTitle,
} from "@/lib/seo";

const FILTERS: Array<ExerciseKind | "all"> = [
  "all",
  "book",
  "coding",
  "demo",
  "math",
];

export function PracticeChapterPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { chapterSlug } = useParams();
  const [filter, setFilter] = useState<ExerciseKind | "all">("all");
  const progress = usePracticeProgress();

  const chapterMeta = chapterSlug
    ? findChapterByFolder(locale, chapterSlug)
    : undefined;
  const chapters = getChapters(locale);
  const chapter = chapters.find((c) => c.number === chapterMeta?.number);

  if (!chapterSlug || !chapterMeta || !chapter) {
    return <Navigate to={practicePath(locale)} replace />;
  }

  const exercises = getExercisesByChapter(chapter.number).filter(
    (e) => filter === "all" || e.kind === filter,
  );

  const practiceChapterRoute = practicePath(locale, chapter.folder);
  const description = t("practice.subtitle");
  const title = formatPageTitle(
    `${t("practice.title")}: ${t("chapter.chapterShort")} ${chapter.number} — ${chapter.title}`,
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DocumentMeta
        locale={locale}
        title={title}
        description={description}
        pathname={practiceChapterRoute}
        alternates={buildPracticeChapterAlternates(
          locale,
          chapter.folder,
          (from, to, folder) => {
            const resolved = resolveLocalizedPath(from, to, folder);
            return { chapterSlug: resolved.chapterSlug };
          },
        )}
        jsonLd={[
          buildLearningResourceJsonLd({
            locale,
            name: title,
            description,
            url: buildAbsoluteUrl(practiceChapterRoute),
          }),
          buildBreadcrumbJsonLd([
            {
              name: t("practice.title"),
              url: buildAbsoluteUrl(practicePath(locale)),
            },
            { name: chapter.title },
          ]),
        ]}
      />
      <AppHeader
        breadcrumbs={
          <>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={practicePath(locale)}>{t("practice.title")}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {t("chapter.chapterShort")} {chapter.number}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </>
        }
      />

      <main className="mx-auto max-w-8xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Button asChild className="mb-6" size="sm" variant="ghost">
          <Link to={practicePath(locale)}>
            <ArrowLeft className="size-4" />
            {t("practice.backToIndex")}
          </Link>
        </Button>

        <div className="mb-8">
          <Badge variant="secondary" className="mb-2">
            {t("chapter.chapterShort")} {chapter.number}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {chapter.title}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {t("practice.chapterExercises", { count: exercises.length })}
          </p>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {FILTERS.map((kind) => (
            <Button
              key={kind}
              onClick={() => setFilter(kind)}
              size="sm"
              type="button"
              variant={filter === kind ? "default" : "outline"}
            >
              {t(
                `practice.filter${kind === "all" ? "All" : kind.charAt(0).toUpperCase() + kind.slice(1)}`,
              )}
            </Button>
          ))}
        </div>

        <div className="space-y-2">
          {exercises.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">
              {t("practice.noExercises")}
            </p>
          ) : (
            exercises.map((exercise) => {
              const content = getLocalizedExerciseContent(exercise, locale);
              const status = progress[exercise.id];
              return (
                <Link
                  key={exercise.id}
                  to={practicePath(locale, chapter.folder, exercise.id)}
                  className={cn(
                    "group flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-ring/40",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {exercise.kind}
                      </Badge>
                      {exercise.offline ? (
                        <Badge
                          variant="outline"
                          className="border-warning text-[10px] text-warning"
                        >
                          {t("exercise.offline")}
                        </Badge>
                      ) : null}
                      {status === "passed" ? (
                        <CheckCircle2 className="size-4 text-success" />
                      ) : null}
                    </div>
                    <p className="truncate font-medium">{content.title}</p>
                    {exercise.bookRef ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {exercise.bookRef}
                      </p>
                    ) : null}
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-ring" />
                </Link>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}