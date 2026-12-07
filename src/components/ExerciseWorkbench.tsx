import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Play,
  RotateCcw,
  Check,
  Copy,
  Loader2,
  Eye,
  EyeOff,
  Square,
} from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { CodeBlock } from "./CodeBlock";
import { PythonEditorPanel } from "./PythonEditorPanel";
import { PythonConsole } from "./PythonConsole";
import { usePyodide } from "./PyodideProvider";
import {
  getLocalizedExerciseContent,
  type Exercise,
  getExerciseFilename,
} from "@/data/exercises";
import {
  isPyodideExecutionCancelledError,
  outputsMatch,
} from "@/lib/pyodide";
import type {
  PythonRunResult,
  PythonRunWithTestsResult,
} from "@/lib/pyodide";
import {
  markExerciseAttempted,
  markExercisePassed,
} from "@/lib/practiceProgress";
import type { Locale } from "@/lib/locale";
import { Alert, AlertDescription, Badge, Button } from "@caeher/ui";

type ExerciseWorkbenchProps = {
  exercise: Exercise;
  locale: Locale;
};

const KIND_LABELS: Record<Exercise["kind"], { en: string; es: string }> = {
  book: { en: "Book exercise", es: "Ejercicio del libro" },
  coding: { en: "Coding", es: "Programación" },
  demo: { en: "Demo", es: "Demo" },
  math: { en: "Math", es: "Matemáticas" },
};

export function ExerciseWorkbench({ exercise, locale }: ExerciseWorkbenchProps) {
  const { t } = useTranslation();
  const pyodide = usePyodide();
  const content = getLocalizedExerciseContent(exercise, locale);
  const filename = getExerciseFilename(exercise);
  const [currentCode, setCurrentCode] = useState(exercise.starterCode);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [stdout, setStdout] = useState("");
  const [stderr, setStderr] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [passed, setPassed] = useState<boolean | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [isPreloading, setIsPreloading] = useState(false);

  useEffect(() => {
    setCurrentCode(exercise.starterCode);
    setHasRun(false);
    setStdout("");
    setStderr("");
    setError(null);
    setPassed(null);
    setShowSolution(false);
    // Reset the Pyodide global namespace so that state mutations (e.g. env-var
    // changes, top-level imports) from the previous exercise do not leak into
    // this one. This is a no-op if Pyodide has not been loaded yet.
    pyodide.resetGlobals();
  }, [exercise.id, exercise.starterCode]);


  useEffect(() => {
    if (pyodide.status === "ready" || pyodide.status === "loading") return;
    setIsPreloading(true);
    pyodide.ensureReady().finally(() => setIsPreloading(false));
  }, [pyodide]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const handleRun = async () => {
    if (exercise.offline) return;

    setIsRunning(true);
    setError(null);
    setStdout("");
    setStderr("");
    setPassed(null);
    markExerciseAttempted(exercise.id);

    const timeoutMs = exercise.timeoutMs ?? 10000;
    const { mode, expectedOutput, testCode } = exercise.validation;

    try {
      let result: PythonRunResult | PythonRunWithTestsResult;
      if (mode === "tests" && testCode) {
        result = await pyodide.runPythonWithTests(
          currentCode,
          testCode,
          timeoutMs,
        );
      } else {
        result = await pyodide.runPython(currentCode, timeoutMs);
      }

      setStdout(result.stdout);
      setStderr(result.stderr);
      setError(result.error ?? null);
      setHasRun(true);

      if (mode === "tests" && testCode) {
        const testPassed = !result.error && result.passed === true;
        setPassed(testPassed);
        if (testPassed) markExercisePassed(exercise.id);
      } else if (mode === "stdout" && expectedOutput) {
        const outputPassed =
          !result.error && outputsMatch(result.stdout, expectedOutput);
        setPassed(outputPassed);
        if (outputPassed) markExercisePassed(exercise.id);
      }
    } catch (err) {
      if (!isPyodideExecutionCancelledError(err)) {
        setError(err instanceof Error ? err.message : String(err));
        setHasRun(true);
        setPassed(false);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    if (pyodide.cancelExecution()) setIsRunning(false);
  };

  const handleReset = () => {
    setCurrentCode(exercise.starterCode);
    setHasRun(false);
    setStdout("");
    setStderr("");
    setError(null);
    setPassed(null);
  };

  const pyodideLoading = pyodide.status === "loading" || isPreloading;
  const pyodideReady = pyodide.status === "ready";
  const kindLabel = KIND_LABELS[exercise.kind][locale];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] gap-6 lg:gap-0 lg:divide-x lg:divide-border min-h-[calc(100vh-12rem)]">
      <section
        aria-label={t("exercise.panelInstructions")}
        className="lg:pr-6 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{kindLabel}</Badge>
          {exercise.bookRef ? (
            <Badge variant="secondary">{exercise.bookRef}</Badge>
          ) : null}
          {exercise.offline ? (
            <Badge className="border-warning text-warning" variant="outline">
              {t("exercise.offline")}
            </Badge>
          ) : null}
        </div>

        <h2 className="text-2xl font-bold tracking-tight">{content.title}</h2>

        <MarkdownRenderer content={content.prompt} />

        {exercise.exampleCode ? (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t("exercise.example")}
            </h3>
            <CodeBlock code={exercise.exampleCode} lang="python" />
          </div>
        ) : content.example ? (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {t("exercise.example")}
            </h3>
            <MarkdownRenderer content={content.example} />
          </div>
        ) : null}

        {exercise.offline ? (
          <Alert variant="warning">
            <AlertDescription>{t("exercise.offlineDescription")}</AlertDescription>
          </Alert>
        ) : null}
      </section>

      <section
        aria-label={t("exercise.panelEditor")}
        className="lg:pl-6 flex flex-col min-h-[480px]"
      >
        <div className="flex-1 rounded-xl overflow-hidden border border-border shadow-xl bg-surface-editor text-foreground flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-muted border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              <div className="size-3 rounded-full bg-destructive/80" />
              <div className="size-3 rounded-full bg-warning/80" />
              <div className="size-3 rounded-full bg-success/80" />
              <span className="ml-2 text-xs font-mono text-muted-foreground select-none">
                {filename}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={handleCopy}
                size="sm"
                type="button"
                variant="outline"
              >
                {copied ? (
                  <Check className="size-3.5 text-success" />
                ) : (
                  <Copy className="size-3.5" />
                )}
              </Button>

              {!exercise.offline ? (
                <>
                  {isRunning ? (
                    <Button
                      onClick={handleCancel}
                      size="sm"
                      type="button"
                      variant="destructive"
                    >
                      <Square className="size-3.5 fill-current" />
                      <span>{t("code.stop")}</span>
                    </Button>
                  ) : (
                    <Button
                      disabled={pyodideLoading}
                      onClick={handleRun}
                      size="sm"
                      type="button"
                    >
                      {pyodideLoading ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Play className="size-3.5 fill-current" />
                      )}
                      <span>
                        {pyodideLoading
                          ? t("code.loadingPython")
                          : t("code.run")}
                      </span>
                    </Button>
                  )}
                  {hasRun ? (
                    <Button
                      onClick={handleReset}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>{t("code.reset")}</span>
                    </Button>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          {pyodideLoading && !pyodideReady && !exercise.offline ? (
            <Alert className="rounded-none border-x-0 border-t-0" variant="warning">
              <Loader2 className="size-3.5 animate-spin" />
              <AlertDescription>
                {pyodide.statusMessage || t("code.preparing")}
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="flex-1 min-h-[280px]">
            <PythonEditorPanel
              code={currentCode}
              onChange={setCurrentCode}
              isEditing={!exercise.offline}
              height="280px"
              readOnly={exercise.offline}
            />
          </div>

          {!exercise.offline ? (
            <PythonConsole
              filename={filename}
              isRunning={isRunning}
              hasRun={hasRun}
              stdout={stdout}
              stderr={stderr}
              error={error}
              passed={
                exercise.validation.mode === "none" ? null : passed
              }
            />
          ) : exercise.solution ? (
            <div className="border-t border-border p-4">
              <Button
                onClick={() => setShowSolution(!showSolution)}
                size="sm"
                type="button"
                variant="outline"
              >
                {showSolution ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
                <span>{t("exercise.showSolution")}</span>
              </Button>
              {showSolution ? (
                <pre className="mt-3 p-3 rounded-lg bg-muted text-xs text-foreground overflow-x-auto">
                  {exercise.solution}
                </pre>
              ) : null}
            </div>
          ) : null}
        </div>

        {exercise.solution && !exercise.offline ? (
          <div className="mt-3">
            <Button
              onClick={() => setShowSolution(!showSolution)}
              size="sm"
              type="button"
              variant="ghost"
            >
              {showSolution ? (
                <EyeOff className="size-3.5" />
              ) : (
                <Eye className="size-3.5" />
              )}
              <span>{t("exercise.showSolution")}</span>
            </Button>
            {showSolution ? (
              <CodeBlock code={exercise.solution} lang="python" />
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
