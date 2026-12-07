import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppHeader } from "../components/AppHeader";
import { ExerciseWorkbench } from "../components/ExerciseWorkbench";
import { getChapters } from "../data/chapters";
import {
  getExerciseById,
  getExercisesByChapter,
  getLocalizedExerciseContent,
} from "../data/exercises";
import { findChapterByFolder } from "../data/content-manifest";
import { useLocale } from "../context/LocaleContext";
import { practicePath } from "../lib/routes";
import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
} from "@caeher/ui";
import { DocumentMeta } from "@/components/DocumentMeta";
import {
  formatPageTitle,
  markdownExcerpt,
} from "@/lib/seo";

export function ExerciseWorkbenchPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { chapterSlug, exerciseId } = useParams();

  const chapterMeta = chapterSlug
    ? findChapterByFolder(locale, chapterSlug)
    : undefined;
  const chapters = getChapters(locale);
  const chapter = chapters.find((c) => c.number === chapterMeta?.number);
  const exercise = exerciseId ? getExerciseById(exerciseId) : undefined;

  if (
    !chapterSlug ||
    !chapterMeta ||
    !chapter ||
    !exercise ||
    exercise.chapter !== chapter.number
  ) {
    return <Navigate to={practicePath(locale)} replace />;
  }

  const chapterExercises = getExercisesByChapter(chapter.number);
  const currentIndex = chapterExercises.findIndex((e) => e.id === exercise.id);
  const prevExercise = currentIndex > 0 ? chapterExercises[currentIndex - 1] : null;
  const nextExercise =
    currentIndex < chapterExercises.length - 1
      ? chapterExercises[currentIndex + 1]
      : null;
  const content = getLocalizedExerciseContent(exercise, locale);

  const exercisePathname = practicePath(locale, chapter.folder, exercise.id);
  const exerciseTitle = formatPageTitle(
    `${content.title} · ${t("chapter.chapterShort")} ${chapter.number}`,
  );
  const exerciseDescription = markdownExcerpt(content.prompt, 160);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DocumentMeta
        locale={locale}
        title={exerciseTitle}
        description={exerciseDescription}
        pathname={exercisePathname}
        noindex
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
              <BreadcrumbLink asChild>
                <Link to={practicePath(locale, chapter.folder)}>
                  {t("chapter.chapterShort")} {chapter.number}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="max-w-[200px] truncate">
                {content.title}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </>
        }
      />

      <main className="mx-auto max-w-8xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Button asChild size="sm" variant="ghost">
            <Link to={practicePath(locale, chapter.folder)}>
              <ArrowLeft className="size-4" />
              {t("practice.backToChapter")}
            </Link>
          </Button>

          <div className="flex items-center gap-2">
            {prevExercise ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  to={practicePath(locale, chapter.folder, prevExercise.id)}
                >
                  <ChevronLeft className="size-4" />
                  {t("practice.prevExercise")}
                </Link>
              </Button>
            ) : null}
            {nextExercise ? (
              <Button asChild size="sm" variant="outline">
                <Link
                  to={practicePath(locale, chapter.folder, nextExercise.id)}
                >
                  {t("practice.nextExercise")}
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <ExerciseWorkbench exercise={exercise} locale={locale} />
      </main>
    </div>
  );
}