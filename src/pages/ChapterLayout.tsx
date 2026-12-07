import {
  lazy,
  Suspense,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  useNavigate,
  useParams,
  Link,
  Navigate,
} from "react-router-dom";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Home,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getChapters,
  findChapterById,
  findSectionById,
  type Chapter,
  type Section,
  SANDBOX_CHAPTER_NUMBERS,
} from "../data/chapters";
import { MarkdownRenderer } from "../components/MarkdownRenderer";
import { TableOfContents } from "../components/TableOfContents";
import { AppHeader } from "../components/AppHeader";
import { useLocale } from "../context/LocaleContext";
import { markChapterRead, getReadChapters } from "../lib/readProgress";
import {
  buildChapterSearchIndex,
  matchesChapterTokens,
  tokenizeSearchQuery,
} from "../lib/search-index";
import { useProgressRevision } from "../hooks/useProgressRevision";
import { cn } from "../lib/utils";
import { resolveLocalizedPath } from "../data/content-manifest";
import { DocumentMeta } from "../components/DocumentMeta";
import {
  buildAbsoluteUrl,
  buildBreadcrumbJsonLd,
  buildChapterAlternates,
  buildChapterTitle,
  buildLearningResourceJsonLd,
  markdownExcerpt,
} from "../lib/seo";
import { chapterPath as chapterRoutePath } from "../lib/routes";
import { LatexText } from "../components/LatexText";
import {
  Badge,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Kbd,
  Progress,
  ScrollArea,
} from "@caeher/ui";

const LazyPyodideProvider = lazy(() =>
  import("../components/PyodideProvider").then((m) => ({
    default: m.PyodideProvider,
  })),
);

function highlightMatch(text: string, query: string): ReactNode {
  if (!query) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-primary/20 text-primary rounded px-0.5">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

function ChapterLayoutInner() {
  const { t } = useTranslation();
  const { locale, homePath, chapterPath } = useLocale();
  const { chapterId, sectionId } = useParams();
  const navigate = useNavigate();
  const chapters = getChapters(locale);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrollPercent, setScrollPercent] = useState(0);
  const progressRevision = useProgressRevision();
  const readChapters = useMemo(() => getReadChapters(), [progressRevision]);
  const chapterSearchIndex = useMemo(
    () => buildChapterSearchIndex(chapters),
    [chapters],
  );

  const validChapter = findChapterById(locale, chapterId);
  const redirectHome = Boolean(chapterId && !validChapter);

  const activeChapter = useMemo(() => {
    return (
      validChapter ??
      chapters[0] ??
      ({
        id: "",
        number: 0,
        title: "",
        filename: "",
        content: "",
        folder: "",
        sections: [],
        aliases: [],
      } as Chapter)
    );
  }, [validChapter, chapters]);

  const activeSection = useMemo(() => {
    return sectionId ? findSectionById(activeChapter, sectionId) : undefined;
  }, [activeChapter, sectionId]);

  const invalidSection = Boolean(sectionId && !activeSection);
  const activeContent = activeSection?.content ?? activeChapter.content;
  const activeTitle = activeSection?.title ?? activeChapter.title;

  useEffect(() => {
    const handleScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const scrollPos = window.scrollY;
      if (docHeight > 0) {
        setScrollPercent((scrollPos / docHeight) * 100);
      } else {
        setScrollPercent(0);
      }
    };
    window.addEventListener("scroll", handleScroll);
    setScrollPercent(0);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [chapterId]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [chapterId, sectionId]);

  useEffect(() => {
    if (!activeChapter.number) return;
    markChapterRead(activeChapter.number);
  }, [activeChapter.number]);

  const filteredChapters = useMemo(() => {
    const queryTokens = tokenizeSearchQuery(deferredQuery);
    if (queryTokens.length === 0) {
      return chapters.map((chapter) => ({ chapter, matchedSection: undefined }));
    }

    return chapters
      .map((chapter) => {
        const chapterIndex = chapterSearchIndex.get(chapter.id);
        const matchedSectionIndex = chapterIndex?.sections.find((section) =>
          matchesChapterTokens(section.tokens, queryTokens),
        );
        const matchedSection = chapter.sections.find(
          (section) => section.id === matchedSectionIndex?.sectionId,
        );

        const matchesChapter =
          (chapterIndex &&
            matchesChapterTokens(chapterIndex.tokens, queryTokens)) ||
          !!matchedSection;

        if (matchesChapter) {
          return { chapter, matchedSection };
        }
        return null;
      })
      .filter(
        (
          item,
        ): item is {
          chapter: Chapter;
          matchedSection: Section | undefined;
        } => item !== null,
      );
  }, [deferredQuery, chapters, chapterSearchIndex]);

  const activeIndex = useMemo(() => {
    return chapters.findIndex((c) => c.id === activeChapter.id);
  }, [activeChapter.id, chapters]);

  const prevChapter = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const nextChapter =
    activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  const activeSectionIndex = useMemo(() => {
    if (!activeSection) return -1;
    return activeChapter.sections.findIndex((s) => s.id === activeSection.id);
  }, [activeChapter.sections, activeSection]);

  const prevNav = useMemo(() => {
    if (activeChapter.sections.length === 0 || activeSectionIndex === -1 || activeSectionIndex === 0) {
      return prevChapter
        ? {
            label: t("chapter.prevChapter"),
            title: `${t("chapter.chapterShort")} ${prevChapter.number}: ${prevChapter.title}`,
            path: chapterPath(prevChapter.folder),
          }
        : null;
    }
    const prevSec = activeChapter.sections[activeSectionIndex - 1];
    return {
      label: t("chapter.prevSection"),
      title: prevSec.title,
      path: chapterPath(activeChapter.folder, prevSec.id),
    };
  }, [activeChapter, activeSectionIndex, prevChapter, t, chapterPath]);

  const nextNav = useMemo(() => {
    if (activeChapter.sections.length === 0) {
      return nextChapter
        ? {
            label: t("chapter.nextChapter"),
            title: `${t("chapter.chapterShort")} ${nextChapter.number}: ${nextChapter.title}`,
            path: chapterPath(nextChapter.folder),
          }
        : null;
    }
    if (activeSectionIndex === -1) {
      const firstSec = activeChapter.sections[0];
      return {
        label: t("chapter.nextSection"),
        title: firstSec.title,
        path: chapterPath(activeChapter.folder, firstSec.id),
      };
    }
    if (activeSectionIndex === activeChapter.sections.length - 1) {
      return nextChapter
        ? {
            label: t("chapter.nextChapter"),
            title: `${t("chapter.chapterShort")} ${nextChapter.number}: ${nextChapter.title}`,
            path: chapterPath(nextChapter.folder),
          }
        : null;
    }
    const nextSec = activeChapter.sections[activeSectionIndex + 1];
    return {
      label: t("chapter.nextSection"),
      title: nextSec.title,
      path: chapterPath(activeChapter.folder, nextSec.id),
    };
  }, [activeChapter, activeSectionIndex, nextChapter, t, chapterPath]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.matches("input, textarea, [contenteditable='true']") ||
          target.closest(".monaco-editor") !== null);
      if (isEditing) return;

      if (e.altKey || e.ctrlKey || e.metaKey) return;

      if ((e.key === "ArrowLeft" || e.key === "[") && prevNav) {
        e.preventDefault();
        navigate(prevNav.path);
      } else if ((e.key === "ArrowRight" || e.key === "]") && nextNav) {
        e.preventDefault();
        navigate(nextNav.path);
      } else if (e.key === "Escape" && menuOpen) {
        e.preventDefault();
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen, navigate, nextNav, prevNav]);

  const documentMeta = useMemo(() => {
    if (redirectHome || invalidSection || !validChapter) {
      return null;
    }

    const pagePath = sectionId
      ? chapterRoutePath(locale, activeChapter.folder, sectionId)
      : chapterRoutePath(locale, activeChapter.folder);
    const title = buildChapterTitle(
      activeChapter.title,
      activeSection?.title,
    );
    const description = markdownExcerpt(activeContent);
    const pageUrl = buildAbsoluteUrl(pagePath);
    const alternates = buildChapterAlternates(
      locale,
      activeChapter.folder,
      sectionId,
      resolveLocalizedPath,
    );

    return {
      title,
      description,
      pathname: pagePath,
      alternates,
      jsonLd: [
        buildLearningResourceJsonLd({
          locale,
          name: title,
          description,
          url: pageUrl,
        }),
        buildBreadcrumbJsonLd([
          {
            name: t("chapter.home"),
            url: buildAbsoluteUrl(homePath()),
          },
          {
            name: activeChapter.title,
            url: buildAbsoluteUrl(chapterRoutePath(locale, activeChapter.folder)),
          },
          ...(activeSection ? [{ name: activeSection.title }] : []),
        ]),
      ],
    };
  }, [
    activeChapter.folder,
    activeChapter.title,
    activeContent,
    activeSection,
    homePath,
    invalidSection,
    locale,
    redirectHome,
    sectionId,
    t,
    validChapter,
  ]);

  if (redirectHome) {
    return <Navigate to={homePath()} replace />;
  }

  if (invalidSection) {
    return <Navigate to={chapterPath(activeChapter.folder)} replace />;
  }

  const breadcrumbs = (
    <>
      <BreadcrumbItem>
        <BreadcrumbLink
          asChild
          className="inline-flex items-center gap-1 hover:text-primary"
        >
          <Link to={homePath()}>
            <Home className="size-3" />
            {t("chapter.home")}
          </Link>
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator>/</BreadcrumbSeparator>
      <BreadcrumbItem>
        {activeSection ? (
          <BreadcrumbLink asChild className="hover:text-primary">
            <Link to={chapterPath(activeChapter.folder)}>
              {t("chapter.chapter")} {activeChapter.number}
            </Link>
          </BreadcrumbLink>
        ) : (
          <BreadcrumbPage>{t("chapter.chapter")} {activeChapter.number}</BreadcrumbPage>
        )}
      </BreadcrumbItem>
      <BreadcrumbSeparator>/</BreadcrumbSeparator>
      <BreadcrumbItem>
        <BreadcrumbPage className="max-w-[200px] truncate">
          <LatexText text={activeTitle} />
        </BreadcrumbPage>
      </BreadcrumbItem>
    </>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {documentMeta ? (
        <DocumentMeta
          locale={locale}
          title={documentMeta.title}
          description={documentMeta.description}
          pathname={documentMeta.pathname}
          alternates={documentMeta.alternates}
          jsonLd={documentMeta.jsonLd}
        />
      ) : null}
      <Progress
        className="fixed top-0 left-0 z-50 h-[3px] w-full rounded-none bg-muted"
        value={scrollPercent}
      />

      <AppHeader
        breadcrumbs={breadcrumbs}
        showMenuButton
        menuOpen={menuOpen}
        onMenuToggle={() => setMenuOpen((value) => !value)}
      />

      <div className="mx-auto max-w-8xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-0 lg:grid-cols-[280px_1fr]">
          <aside
            className={cn(
              "fixed inset-0 top-16 z-30 w-full bg-background lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-64px)] lg:w-auto lg:border-r lg:border-border lg:bg-transparent overflow-hidden px-4 lg:px-0 py-6 pr-0 lg:pr-6 transition-all duration-200",
              menuOpen ? "block" : "hidden",
            )}
          >
            <ScrollArea className="h-full">
              <div className="space-y-5 pb-8">
                <Button
                  asChild
                  className="w-full justify-start lg:hidden"
                  variant="outline"
                >
                  <Link to={homePath()} onClick={() => setMenuOpen(false)}>
                    <Home className="size-4" />
                    {t("chapter.allChapters")}
                  </Link>
                </Button>

                <InputGroup>
                  <InputGroupAddon>
                    <Search className="size-4 text-muted-foreground" />
                  </InputGroupAddon>
                  <InputGroupInput
                    type="text"
                    placeholder={t("chapter.searchPlaceholder")}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query ? (
                    <InputGroupAddon align="inline-end">
                      <Button
                        className="size-7"
                        onClick={() => setQuery("")}
                        size="icon-xs"
                        type="button"
                        variant="ghost"
                        aria-label={t("chapter.clearSearch")}
                      >
                        <X className="size-3.5" />
                      </Button>
                    </InputGroupAddon>
                  ) : null}
                </InputGroup>

                <nav className="space-y-1" aria-label={t("chapter.chaptersNav")}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-3 mb-2">
                    {t("chapter.chaptersNav")}
                  </p>
                  {filteredChapters.length > 0 ? (
                    filteredChapters.map(({ chapter, matchedSection }) => {
                      const isActive = activeChapter.id === chapter.id;
                      const isRead = readChapters.has(String(chapter.number));
                      return (
                        <Button
                          key={chapter.id}
                          className={cn(
                            "group h-auto w-full justify-start gap-3 px-3 py-2 text-left",
                            isActive && "bg-accent text-accent-foreground font-medium",
                          )}
                          onClick={() => {
                            const path = matchedSection
                              ? chapterPath(chapter.folder, matchedSection.id)
                              : chapterPath(chapter.folder);
                            navigate(path);
                            setMenuOpen(false);
                          }}
                          type="button"
                          variant="ghost"
                        >
                          <span
                            className={cn(
                              "flex size-5.5 shrink-0 items-center justify-center rounded text-[11px] font-bold transition-all duration-150",
                              isActive
                                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/10"
                                : "bg-muted text-muted-foreground group-hover:bg-muted/80 group-hover:text-foreground",
                            )}
                          >
                            {chapter.number}
                          </span>
                          <div className="flex flex-col flex-1 min-w-0">
                            <span className="leading-snug truncate">
                              {highlightMatch(chapter.title, deferredQuery)}
                            </span>
                            {matchedSection && (
                              <span className="text-xs text-muted-foreground truncate">
                                § {highlightMatch(matchedSection.title, deferredQuery)}
                              </span>
                            )}
                          </div>
                          {isRead && !isActive ? (
                            <CheckCircle2 className="size-3.5 shrink-0 text-success" />
                          ) : null}
                        </Button>
                      );
                    })
                  ) : deferredQuery ? (
                    <div className="px-3 py-6 text-center">
                      <p className="text-xs text-muted-foreground">
                        {t("chapter.noResultsFor", { query: deferredQuery })}
                      </p>
                      <button
                        onClick={() => setQuery("")}
                        className="mt-2 text-xs text-primary font-medium hover:underline cursor-pointer"
                        type="button"
                      >
                        {t("chapter.clearSearch")}
                      </button>
                    </div>
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                      {t("chapter.noResults")}
                    </div>
                  )}
                </nav>
              </div>
            </ScrollArea>
          </aside>

          <div className="grid grid-cols-1 xl:grid-cols-[1fr_256px] gap-0 py-8 lg:pl-10">
            <article className="min-w-0 pr-0 xl:pr-10">
              <div className="mb-8 border-b border-border pb-6">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <Badge variant="secondary" className="rounded-full">
                      {t("chapter.chapter")} {activeChapter.number}
                    </Badge>
                    <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
                      <LatexText text={activeTitle} />
                    </h2>
                    {activeSection ? (
                      <p className="mt-2 text-sm text-muted-foreground">
                        <LatexText text={activeChapter.title} />
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="min-h-[400px]">
                <MarkdownRenderer content={activeContent} />
                {!activeSection && activeChapter.sections.length > 0 ? (
                  <section className="not-prose mt-10 grid gap-3 sm:grid-cols-2">
                    {activeChapter.sections.map((section) => (
                      <Link
                        key={section.id}
                        to={chapterPath(activeChapter.folder, section.id)}
                      >
                        <Card className="group h-full transition-all duration-150 hover:border-primary/60">
                          <CardHeader className="gap-2">
                            <CardTitle className="text-sm group-hover:text-primary transition-colors">
                              <LatexText text={section.title} />
                            </CardTitle>
                            <CardDescription className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                              {t("chapter.openSection")}{" "}
                              <ChevronRight className="size-3.5" />
                            </CardDescription>
                          </CardHeader>
                        </Card>
                      </Link>
                    ))}
                  </section>
                ) : null}
              </div>

              <div className="mt-16 flex flex-wrap gap-4 items-center justify-between border-t border-border pt-8 pb-12">
                {prevNav ? (
                  <Card className="group max-w-[280px] w-full hover:border-primary transition-all duration-200">
                    <button
                      type="button"
                      aria-keyshortcuts="ArrowLeft ["
                      className="w-full text-left"
                      onClick={() => navigate(prevNav.path)}
                    >
                    <CardContent className="flex flex-col items-start gap-1 p-4.5 text-left">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">
                        <ChevronLeft className="size-3.5" /> {prevNav.label}
                        <span className="hidden sm:flex gap-0.5">
                          <Kbd>←</Kbd>
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate w-full">
                        <LatexText text={prevNav.title} />
                      </span>
                    </CardContent>
                    </button>
                  </Card>
                ) : (
                  <div className="w-full max-w-[280px]" />
                )}

                {nextNav ? (
                  <Card className="group max-w-[280px] w-full hover:border-primary transition-all duration-200">
                    <button
                      type="button"
                      aria-keyshortcuts="ArrowRight ]"
                      className="w-full text-right"
                      onClick={() => navigate(nextNav.path)}
                    >
                    <CardContent className="flex flex-col items-end gap-1 p-4.5 text-right">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">
                        {nextNav.label}
                        <span className="hidden sm:flex gap-0.5">
                          <Kbd>→</Kbd>
                        </span>
                        <ChevronRight className="size-3.5" />
                      </span>
                      <span className="text-sm font-semibold text-foreground truncate w-full">
                        <LatexText text={nextNav.title} />
                      </span>
                    </CardContent>
                    </button>
                  </Card>
                ) : (
                  <div className="w-full max-w-[280px]" />
                )}
              </div>
            </article>

            <TableOfContents
              chapterFolder={activeChapter.folder}
              sections={activeChapter.sections}
              activeSectionId={activeSection?.id}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChapterLayout() {
  const { locale } = useLocale();
  const { chapterId } = useParams();
  const chapter = findChapterById(locale, chapterId);
  const needsPyodide = chapter ? SANDBOX_CHAPTER_NUMBERS.has(chapter.number) : false;

  if (needsPyodide) {
    return (
      <Suspense fallback={<ChapterLayoutInner />}>
        <LazyPyodideProvider>
          <ChapterLayoutInner />
        </LazyPyodideProvider>
      </Suspense>
    );
  }

  return <ChapterLayoutInner />;
}
