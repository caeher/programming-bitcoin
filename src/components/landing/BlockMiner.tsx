import { useCallback, useEffect, useRef, useState } from "react";
import { Pickaxe } from "lucide-react";
import { Button } from "@caeher/ui";
import { useTranslation } from "react-i18next";
import {
  GENESIS_PREV,
  hashBlock,
  meetsTarget,
  TARGET_PREFIX,
  type MinedBlock,
} from "../../lib/miner";

const BATCH = 40;
const VISIBLE_BLOCKS = 4;
const HASH_CHARS = 12;

function Hash({ value }: { value: string }) {
  const short = value.slice(0, HASH_CHARS);
  const zeros = short.match(/^0*/)?.[0] ?? "";
  return (
    <span title={value}>
      <span className="text-(--btc)">{zeros}</span>
      {short.slice(zeros.length)}…
    </span>
  );
}

/** Mines toy blocks with real double SHA-256 and links each one to the last. */
export function BlockMiner() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const runRef = useRef(0);
  const busyRef = useRef(false);
  const chainRef = useRef<MinedBlock[]>([]);
  const [chain, setChain] = useState<MinedBlock[]>([]);
  const [attempt, setAttempt] = useState<{ nonce: number; hash: string } | null>(null);
  const [failed, setFailed] = useState(false);

  const mine = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    const run = ++runRef.current;
    const tip: MinedBlock | undefined = chainRef.current[chainRef.current.length - 1];
    const prev = tip?.hash ?? GENESIS_PREV;
    const height = tip ? tip.height + 1 : 0;
    setFailed(false);

    try {
      for (let start = 0; ; start += BATCH) {
        const hashes = await Promise.all(
          Array.from({ length: BATCH }, (_, i) => hashBlock(prev, height, start + i)),
        );
        if (run !== runRef.current) return;
        const hit = hashes.findIndex(meetsTarget);
        if (hit >= 0) {
          chainRef.current = [
            ...chainRef.current,
            { height, prev, nonce: start + hit, hash: hashes[hit] },
          ].slice(-VISIBLE_BLOCKS);
          setChain(chainRef.current);
          break;
        }
        setAttempt({ nonce: start + BATCH - 1, hash: hashes[BATCH - 1] });
        // Yield a frame so attempts are visible and the page stays responsive.
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (run !== runRef.current) return;
      }
    } catch {
      // crypto.subtle is missing on insecure origins.
      setFailed(true);
    }
    busyRef.current = false;
    setAttempt(null);
  }, []);

  // Mine the first block on arrival, unless the reader prefers reduced motion.
  useEffect(() => {
    const root = rootRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (chainRef.current.length === 0) void mine();
      },
      { threshold: 0.4 },
    );
    if (root && !reduced) observer.observe(root);
    return () => {
      observer.disconnect();
      runRef.current++;
      busyRef.current = false;
    };
  }, [mine]);

  const latest: MinedBlock | undefined = chain[chain.length - 1];
  const current = attempt ?? latest;
  const slots: (MinedBlock | undefined)[] = Array.from({ length: VISIBLE_BLOCKS }, (_, i) => chain[i]);

  return (
    <div ref={rootRef}>
      <div className="flex flex-col gap-5 border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 font-mono text-sm tabular-nums">
          <dt className="text-muted-foreground">{t("landing.mining.target")}</dt>
          <dd>
            <span className="text-(--btc)">{TARGET_PREFIX}</span>…
          </dd>
          <dt className="text-muted-foreground">nonce</dt>
          <dd>{current?.nonce ?? "-"}</dd>
          <dt className="text-muted-foreground">hash</dt>
          <dd>{current ? <Hash value={current.hash} /> : "-"}</dd>
        </dl>
        <Button
          type="button"
          size="lg"
          className="landing-cta shrink-0"
          aria-disabled={attempt !== null}
          onClick={() => void mine()}
        >
          <Pickaxe className="size-4" aria-hidden="true" />
          {attempt ? t("landing.mining.busy") : t("landing.mining.action")}
        </Button>
      </div>
      <p
        role="status"
        className={failed ? "mt-3 text-sm text-muted-foreground" : "sr-only"}
      >
        {failed
          ? t("landing.mining.error")
          : latest
            ? t("landing.mining.found", { height: latest.height, nonce: latest.nonce })
            : ""}
      </p>

      <ol className="landing-chain mt-8">
        {slots.map((block, i) =>
          block ? (
            <li key={block.height} className="landing-block">
              <strong className="landing-pixel text-2xl font-normal">
                #{block.height}
              </strong>
              <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
                <dt className="text-muted-foreground">prev</dt>
                <dd>
                  <Hash value={block.prev} />
                </dd>
                <dt className="text-muted-foreground">nonce</dt>
                <dd>{block.nonce}</dd>
                <dt className="text-muted-foreground">hash</dt>
                <dd>
                  <Hash value={block.hash} />
                </dd>
              </dl>
            </li>
          ) : (
            <li
              key={`empty-${i}`}
              className="landing-block landing-block--empty"
              aria-hidden="true"
            />
          ),
        )}
      </ol>
    </div>
  );
}
