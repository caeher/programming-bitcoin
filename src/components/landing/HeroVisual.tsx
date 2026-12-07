import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../context/LocaleContext";
import type { Chapter } from "../../data/chapters";
import { SHAPES, type ShapeName } from "../../lib/particleShapes";
import { ParticleField } from "./ParticleField";

const CYCLE_MS = 7000;
const DETAILS: Record<ShapeName, { chapter: number; formula: string }> = {
  coin: { chapter: 5, formula: "1 BTC = 10⁸ sats" },
  curve: { chapter: 2, formula: "y² = x³ + 7" },
  merkle: { chapter: 11, formula: "hash256(L + R)" },
  chain: { chapter: 9, formula: "hash256(header)" },
};

export function HeroVisual({ chapters }: { chapters: Chapter[] }) {
  const { t } = useTranslation();
  const { chapterPath } = useLocale();
  const [shape, setShape] = useState<ShapeName>("coin");
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setShape((current) => SHAPES[(SHAPES.indexOf(current) + 1) % SHAPES.length]);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [auto]);

  const { chapter: number, formula } = DETAILS[shape];
  const chapter = chapters.find((item) => item.number === number);

  return (
    <div className="min-w-0">
      <div className="landing-reticle relative h-[clamp(300px,56svh,560px)]">
        <ParticleField shape={shape} />
      </div>
      <div className="mt-3 flex min-h-7 items-center justify-between gap-4 text-sm text-muted-foreground">
        <span className="shrink-0 font-mono">{formula}</span>
        {chapter ? (
          <Link
            to={chapterPath(chapter.folder)}
            // Stop cycling so the link does not change under the user.
            onFocus={() => setAuto(false)}
            onPointerEnter={() => setAuto(false)}
            className="inline-flex min-w-0 items-center gap-1.5 py-1 underline-offset-4 hover:text-foreground hover:underline"
          >
            <span className="truncate">
              {chapter.number}. {chapter.title}
            </span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <div
        role="group"
        aria-label={t("landing.shapes.label")}
        className="mt-3 grid grid-cols-4 gap-1.5"
      >
        {SHAPES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={shape === name}
            onClick={() => {
              setAuto(false);
              setShape(name);
            }}
            className="landing-shape"
          >
            {t(`landing.shapes.${name}`)}
          </button>
        ))}
      </div>
    </div>
  );
}
