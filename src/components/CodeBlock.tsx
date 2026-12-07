import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Copy } from "lucide-react";
import { codeToHtml } from "shiki";
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@caeher/ui";

interface CodeBlockProps {
  code: string;
  lang?: string;
}

export function CodeBlock({ code, lang = "python" }: CodeBlockProps) {
  const { t } = useTranslation();
  const [html, setHtml] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function highlight() {
      try {
        const highlighted = await codeToHtml(code, {
          lang: lang || "python",
          theme: "github-dark",
        });
        if (isMounted) {
          setHtml(highlighted);
        }
      } catch (err) {
        console.error("Shiki highlight error:", err);
        if (isMounted) {
          setHtml("");
        }
      }
    }
    highlight();
    return () => {
      isMounted = false;
    };
  }, [code, lang]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="relative group my-6 rounded-lg overflow-hidden border border-border shadow-lg bg-surface-editor">
      <div className="absolute right-3 top-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button onClick={handleCopy} size="icon" type="button" variant="outline">
              {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{copied ? t("code.copied") : t("code.copy")}</TooltipContent>
        </Tooltip>
      </div>
      <div className="flex items-center justify-between px-4 py-1.5 bg-muted border-b border-border text-xs font-mono text-muted-foreground">
        <span>{lang}</span>
      </div>
      {html ? (
        <div
          className="p-4 font-mono text-sm overflow-x-auto [&>pre]:!bg-transparent [&>pre]:!m-0 [&>pre]:!p-0 text-foreground"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <div className="p-4 font-mono text-sm overflow-x-auto text-foreground">
          <pre>{code}</pre>
        </div>
      )}
    </div>
  );
}