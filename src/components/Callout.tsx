import React from "react";
import { AlertCircle, Info, Lightbulb, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@caeher/ui";
import { cn } from "../lib/utils";
import { LatexText } from "./LatexText";

type CalloutVariant = "important" | "tip" | "warning" | "note";

const variantConfig: Record<
  CalloutVariant,
  {
    labelKey: `callout.${CalloutVariant}`;
    icon: typeof Info;
    alertVariant: "default" | "warning" | "success" | "destructive" | "info";
  }
> = {
  important: {
    labelKey: "callout.important",
    icon: AlertCircle,
    alertVariant: "warning",
  },
  tip: {
    labelKey: "callout.tip",
    icon: Lightbulb,
    alertVariant: "success",
  },
  warning: {
    labelKey: "callout.warning",
    icon: TriangleAlert,
    alertVariant: "destructive",
  },
  note: {
    labelKey: "callout.note",
    icon: Info,
    alertVariant: "default",
  },
};

export function parseCallout(text: string): { variant: CalloutVariant; body: string } | null {
  const match = text.match(/^\[!(\w+)\]\s*([\s\S]*)$/i);
  if (!match) return null;
  const variant = match[1].toLowerCase() as CalloutVariant;
  if (!(variant in variantConfig)) return null;
  return { variant, body: match[2].trim() };
}

function renderLatexInChildren(children: React.ReactNode): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child === "string") {
      return <LatexText text={child} />;
    }
    if (typeof child === "number") {
      return String(child);
    }
    if (React.isValidElement(child)) {
      const element = child as React.ReactElement<any>;
      if (
        element.props &&
        typeof element.props === "object" &&
        "children" in element.props &&
        element.props.children !== undefined
      ) {
        return React.cloneElement(
          element,
          undefined,
          renderLatexInChildren(element.props.children as React.ReactNode),
        );
      }
    }
    return child;
  });
}

export function Callout({
  variant,
  children,
}: {
  variant: CalloutVariant;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <Alert
      className={cn("my-6 not-prose shadow-sm", variant === "note" && "bg-muted/40")}
      variant={config.alertVariant}
    >
      <Icon className="size-4 shrink-0 opacity-80" />
      <AlertTitle className="text-xs font-bold uppercase tracking-wider opacity-80">
        {t(config.labelKey)}
      </AlertTitle>
      <AlertDescription className="text-sm leading-relaxed text-foreground [&>p]:m-0">
        {renderLatexInChildren(children)}
      </AlertDescription>
    </Alert>
  );
}
