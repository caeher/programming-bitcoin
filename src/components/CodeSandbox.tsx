import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Play,
  RotateCcw,
  Check,
  Copy,
  Loader2,
  Edit2,
  Eye,
  Square,
} from "lucide-react";
import { usePyodideOptional } from "./PyodideProvider";
import { PythonEditorPanel } from "./PythonEditorPanel";
import { PythonConsole } from "./PythonConsole";
import {
  isPyodideExecutionCancelledError,
  outputsMatch,
} from "@/lib/pyodide";
import {
  Alert,
  AlertDescription,
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@caeher/ui";

interface CodeSandboxProps {
  code: string;
  expectedOutput?: string;
  filename?: string;
}

export function CodeSandbox({
  code,
  expectedOutput = "",
  filename = "main.py",
}: CodeSandboxProps) {
  const { t } = useTranslation();
  const pyodide = usePyodideOptional();
  const [currentCode, setCurrentCode] = useState(code);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [stdout, setStdout] = useState("");
  const [stderr, setStderr] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPreloading, setIsPreloading] = useState(false);

  useEffect(() => {
    setCurrentCode(code);
  }, [code]);

  useEffect(() => {
    if (!pyodide || pyodide.status === "ready" || pyodide.status === "loading") return;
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
    if (!pyodide) {
      setError(t("code.pythonUnavailable"));
      setHasRun(true);
      return;
    }

    setIsRunning(true);
    setError(null);
    setStdout("");
    setStderr("");

    try {
      const result = await pyodide.runPython(currentCode);
      setStdout(result.stdout);
      setStderr(result.stderr);
      setError(result.error ?? null);
      setHasRun(true);
    } catch (err) {
      if (!isPyodideExecutionCancelledError(err)) {
        setError(err instanceof Error ? err.message : String(err));
        setHasRun(true);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    if (pyodide?.cancelExecution()) setIsRunning(false);
  };

  const handleReset = () => {
    setCurrentCode(code);
    setHasRun(false);
    setStdout("");
    setStderr("");
    setError(null);
    pyodide?.resetGlobals();
  };

  const pyodideLoading = pyodide?.status === "loading" || isPreloading;
  const pyodideReady = pyodide?.status === "ready";
  const matchExpected =
    hasRun && !error && expectedOutput
      ? outputsMatch(stdout, expectedOutput)
      : null;

  return (
    <div className="relative my-8 rounded-xl overflow-hidden border border-border shadow-xl bg-surface-editor text-foreground not-prose">
      <div className="flex items-center justify-between px-4 py-3 bg-muted border-b border-border">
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
            onClick={() => setIsEditing(!isEditing)}
            size="sm"
            type="button"
            variant="outline"
          >
            {isEditing ? (
              <>
                <Eye className="size-3.5" />
                <span>{t("code.preview")}</span>
              </>
            ) : (
              <>
                <Edit2 className="size-3.5" />
                <span>{t("code.edit")}</span>
              </>
            )}
          </Button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={handleCopy}
                size="sm"
                type="button"
                variant="outline"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-success" />
                    <span>{t("code.copied")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    <span>{t("code.copyShort")}</span>
                  </>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("code.copy")}</TooltipContent>
          </Tooltip>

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
          ) : !hasRun ? (
            <Button
              disabled={pyodideLoading}
              onClick={handleRun}
              size="sm"
              type="button"
            >
              {isRunning || pyodideLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Play className="size-3.5 fill-current" />
              )}
              <span>
                {pyodideLoading
                  ? t("code.loadingPython")
                  : isRunning
                    ? t("code.running")
                    : t("code.run")}
              </span>
            </Button>
          ) : (
            <Button
              onClick={handleReset}
              size="sm"
              type="button"
              variant="outline"
            >
              <RotateCcw className="size-3.5" />
              <span>{t("code.reset")}</span>
            </Button>
          )}
        </div>
      </div>

      {pyodideLoading && !pyodideReady ? (
        <Alert className="rounded-none border-x-0 border-t-0" variant="warning">
          <Loader2 className="size-3.5 animate-spin" />
          <AlertDescription>
            {pyodide?.statusMessage || t("code.preparing")}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="relative h-[250px]">
        <PythonEditorPanel
          code={currentCode}
          onChange={setCurrentCode}
          isEditing={isEditing}
          height="250px"
        />
      </div>

      <PythonConsole
        filename={filename}
        isRunning={isRunning}
        hasRun={hasRun}
        stdout={stdout}
        stderr={stderr}
        error={error}
        matchExpected={matchExpected}
      />
    </div>
  );
}
