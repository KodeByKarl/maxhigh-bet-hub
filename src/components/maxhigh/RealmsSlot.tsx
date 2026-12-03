import { SlotControlDeck } from "./SlotControlDeck";
import "./realms/abyssal-pearls.css";
import { CosmicControls } from "./comet-carnival/CosmicControls";
import { CaptainConsole } from "./lighthouse-loot/CaptainConsole";
import { MoonjellyPod } from "./moonjelly-bay/MoonjellyPod";
import { ObservatoryConsole } from "./starfall-sanctum/ObservatoryConsole";
import { CometIdentity } from "./comet-carnival/CometIdentity";
import "./realms/illustrated-reels.css";
/**
 * Realms family slot — one component for all 50 titles (cluster-pay tumble).
 * The server resolves every spin; this file plays back the animation script.
 *
 * Performance notes:
 * - Playback is abortable (unmount / overlapping spin) to avoid stale setState.
 * - Timed overlays (banner / win popup) share a cleared timeout registry.
 * - Auto / free-spin loops call a stable spinRef to avoid stale closures.
 * - Reel cells are memoized; engine math stays off the animation thread.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { FastForward, Info, RotateCcw, RotateCw, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { formatMoney, formatMoneyCompact } from "@/lib/currency";
import {
  findRealmsGame,
  realmsBuyMaxQuantity,
  realmsBuyPricePerSpin,
  realmsDefaultConfig,
  type RealmsGameDef,
} from "@/lib/realms";
import type { RealmsConfig } from "@/lib/realms/schema";
import {
  getRealmsEngineConfigFn,
  getRealmsSessionFn,
  realmsBuyFeatureFn,
  realmsFreeSpinFn,
  realmsSpinFn,
} from "@/functions/realms";
import { realmsAudio } from "./realms/audio";
import { ANIM } from "./realms/animationConfig";
import {
  getAutoSpinGapMs,
  getDropWaitMs,
  getPopWaitMs,
  getRefillWaitMs,
  scaleWaitMs,
} from "./realms/playbackHelpers";
import { BetSelectModal } from "./realms/BetSelectModal";
import { buildBuyScatterIntroBoard, initialBoard } from "./realms/engine/gridState";
import { BET_STEPS } from "./realms/engine/paytable";
import { createEngineCtx, type BoardCell, type SpinScript } from "./realms/engine/types";
import { WinCelebration } from "./realms/WinCelebration";
import { FreeSpinsCongrats } from "./realms/FreeSpinsCongrats";
import { FreeSpinsTriggerModal } from "./realms/FreeSpinsTriggerModal";
import { BuyFeatureModal } from "./realms/BuyFeatureModal";
import { PaytableModal } from "./realms/PaytableModal";
import { AutoSpinModal, type AutoSpinOptions } from "./realms/AutoSpinModal";
import { ReelGrid, type ReelVisuals } from "./realms/ReelGrid";
import type { ReelPhase, SymbolArt } from "./realms/ReelCell";
import { realmsCssVars, realmsTheme } from "./realms/theme";
import { freeSpinsProgress } from "./bonus/freeSpinsProgress";
import { BUY_BONUS_DEFAULT_QUANTITY, buyBonusTotal } from "@/lib/buy-bonus";

type Phase = ReelPhase;
type Slot = BoardCell | null;
type WinPopup = {
  amount: number;
  baseEarn?: number | null;
  multiplier?: number | null;
};
type FsSummary = {
  amount: number;
  baseEarn: number;
  multiplier: number;
  spinsPlayed: number;
};

/** Stable empty collections — avoid allocating on every clear. */
const EMPTY_SET = new Set<string>();
const EMPTY_PAY = new Map<string, number>();
const EMPTY_FALL: Record<string, number> = Object.freeze({}) as Record<string, number>;
/** Always exactly `cells` slots — never shrink the grid. */
function asSlots(board: BoardCell[], cells: number): Slot[] {
  const slots: Slot[] = Array.from({ length: cells }, () => null);
  const n = Math.min(board.length, slots.length);
  for (let i = 0; i < n; i++) slots[i] = board[i];
  return slots;
}

function betIndex(bet: number) {
  const i = BET_STEPS.findIndex((v) => v >= bet);
  if (i === -1) return BET_STEPS.length - 1;
  return i;
}

/** Prefetch symbol + backdrop images once (browser cache / decode ahead of spin). */
function preloadAssets(urls: string[]) {
  if (typeof Image === "undefined") return;
  for (const src of urls) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
  }
}

/** Games that use the one-line mini toast; the value is the CSS class prefix (`<prefix>-toast`, `<prefix>-toast__pill`). */
const MINI_TOAST_PREFIX: Record<string, string | undefined> = {
  "tortoise-treasury": "tr",
  "thunderbird-totem": "tb",
  "tesla-tower": "ts",
  "tarot-twilight": "tt",
  "steamforge-express": "se",
  "stag-spirit-glade": "stg",
  "snowglobe-sorcery": "sg",
  "shogun-sakura": "sk",
  "ashfall-citadel": "ashfall",
  "asteroid-miners": "am",
  "babylon-gardens": "bab",
  "brass-zeppelin": "zep",
  "canopy-kingdom": "can",
  "celtic-clover-court": "cel",
  "cinder-crown": "cin",
  "constellation-keep": "con",
  "cosmic-koi": "koi",
  "crane-pavilion": "cra",
  "firefly-hollow": "fh",
  "frostbound-fjord": "ff",
  "gearspring-gala": "gs",
  "glacier-glyphs": "gg",
  "hexbound-library": "hx",
  "magma-anvil": "ma",
  "saturn-rings": "sn",
  "salamander-sun": "ss",
  "rocket-rendezvous": "rv",
  "potion-parlor": "pz",
  "polar-prism": "pr",
  "persian-peacock": "pp",
  "orchid-oasis": "oc",
  "obsidian-oracle": "oo",
  "northwind-narwhal": "nw",
  "nebula-nomads": "nn",
  "moonwell-mysteries": "mw",
  "monsoon-grove": "mg",
  "monarch-meadow": "mm",
  "hummingbird-haven": "hb",
  "clockwork-cache": "cw",
};

export function RealmsSlot({ gameId }: { gameId?: string; gameName?: string }) {
  const def = gameId ? findRealmsGame(gameId) : undefined;
  if (!def) {
    return (
      <div className="grid h-full w-full place-items-center bg-black text-sm font-bold text-white/70">
        This game is not available.
      </div>
    );
  }
  return <RealmsTable key={def.id} def={def} />;
}

function RealmsTable({ def }: { def: RealmsGameDef }) {
  const gameId = def.id;
  const cells = def.board.cols * def.board.rows;
  const audio = useMemo(() => realmsAudio(def), [def]);
  const theme = useMemo(() => realmsTheme(def), [def]);
  const themeVars = useMemo(() => realmsCssVars(theme), [theme]);
  const [cfg, setCfg] = useState<RealmsConfig>(() => realmsDefaultConfig(def.id));
  const art = useMemo<SymbolArt>(() => {
    const labelOf = new Map<string, string>(cfg.symbols.map((s) => [s.id, s.label]));
    const kinds = Object.keys(theme.assets.icons) as (keyof SymbolArt)[];
    return Object.fromEntries(
      kinds.map((k) => [k, { src: theme.assets.icons[k], label: labelOf.get(k) ?? k }]),
    ) as SymbolArt;
  }, [cfg.symbols, theme]);
  const { user, setBalanceLocal, refreshJackpot } = useAuth();
  const balance = user?.balance ?? 0;
  const playSessionIdRef = useRef<string | null>(null);
  const [bet, setBet] = useState(5);
  const [ante, setAnte] = useState(false);
  const [slots, setSlots] = useState<Slot[]>(() =>
    asSlots(initialBoard(createEngineCtx(cfg, def.board)), cells),
  );
  const [phase, setPhase] = useState<Phase>("idle");
  const [winningKeys, setWinningKeys] = useState<Set<string>>(EMPTY_SET);
  const [payoutByKey, setPayoutByKey] = useState<Map<string, number>>(EMPTY_PAY);
  const [spawnedKeys, setSpawnedKeys] = useState<Set<string>>(EMPTY_SET);
  const [fallenKeys, setFallenKeys] = useState<Set<string>>(EMPTY_SET);
  const [fallDistance, setFallDistance] = useState<Record<string, number>>(EMPTY_FALL);
  const [autoSpin, setAutoSpin] = useState(false);
  const [autoSpinModalOpen, setAutoSpinModalOpen] = useState(false);
  const [autoSpinConfig, setAutoSpinConfig] = useState<AutoSpinOptions | null>(null);
  const [remainingAutoSpins, setRemainingAutoSpins] = useState<number | "infinity">(0);
  const startBalance = useRef(balance);
  const [turbo, setTurbo] = useState(false);
  const [lastWin, setLastWin] = useState(0);
  const [freeSpins, setFreeSpins] = useState(0);
  const [fsPlayed, setFsPlayed] = useState(0);
  /** False until the stored bonus session has been read, so a paid feature that is still open can't be bypassed by an early click. */
  const [sessionReady, setSessionReady] = useState(false);
  /** True from the confirmed purchase until the Free Spins announcement is dismissed: the HUD counter stays hidden meanwhile. */
  const [buyPresenting, setBuyPresenting] = useState(false);
  const [inFree, setInFree] = useState(false);
  const [fsSessionWin, setFsSessionWin] = useState(0);
  const [dropTotal, setDropTotal] = useState(0);
  const [tumbleStepWin, setTumbleStepWin] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [winPopup, setWinPopup] = useState<WinPopup | null>(null);
  const [fsSummary, setFsSummary] = useState<FsSummary | null>(null);
  const [triggerModalCount, setTriggerModalCount] = useState<number | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [betModalOpen, setBetModalOpen] = useState(false);
  const [fsPaused, setFsPaused] = useState(false);
  const [muted, setMuted] = useState(() => audio.isMuted);

  const busy = phase !== "idle";
  const totalBet = +(bet * (ante ? cfg.anteBetMult : 1)).toFixed(2);
  const buyPricePerSpin = useCallback(
    (quantity: number) => realmsBuyPricePerSpin(gameId, cfg, quantity),
    [cfg, gameId],
  );
  // Panther shows the price of one spin at the starting bet (₱1, quantity 1).
  const buyCost = buyBonusTotal(
    bet,
    buyPricePerSpin(BUY_BONUS_DEFAULT_QUANTITY),
    BUY_BONUS_DEFAULT_QUANTITY,
  );

  const busyRef = useRef(false);
  const skipRef = useRef(false);
  const turboRef = useRef(turbo);
  const mountedRef = useRef(true);
  const playbackGen = useRef(0);
  const freeSpinsRef = useRef(freeSpins);
  const fsSessionRef = useRef(fsSessionWin);
  const fsSpinsPlayedRef = useRef(0);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const spinRef = useRef<(asFree?: boolean) => Promise<void>>(async () => undefined);
  const triggerModalResolveRef = useRef<(() => void) | null>(null);

  turboRef.current = turbo;
  freeSpinsRef.current = freeSpins;
  fsSessionRef.current = fsSessionWin;

  const reelVisuals: ReelVisuals = {
    slots,
    phase,
    winningKeys,
    payoutByKey,
    spawnedKeys,
    fallenKeys,
    fallDistance,
  };

  const clearTrackedTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current.clear();
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id);
      if (mountedRef.current) fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  /** Overlay toast — never inserts into HUD (avoids layout jump). */
  const notifyCashflow = useCallback(
    (delta: number, label: "bet" | "win" | "scatter" | "cap") => {
      const abs = formatMoney(Math.abs(delta));
      if (gameId === "abyssal-pearls") {
        // Abyssal Pearls: a small single-line pill at the top (never over the reels or controls); the toast wrapper is made
        // transparent by `.abp-toast` in abyssal-ui.css so no dark box shows around the pill.
        const isWin = label !== "bet";
        const title =
          label === "scatter" ? "Scatter" : label === "cap" ? "Cap" : isWin ? "Win" : "Bet";
        const sign = label === "bet" || delta < 0 ? "−" : "+";
        toast.custom(
          () => (
            <div className="abp-toast__pill" data-kind={isWin ? "win" : "bet"} role="status">
              <span>{title}</span>
              <strong>
                {sign}
                {abs}
              </strong>
            </div>
          ),
          { duration: isWin ? 1500 : 1000, position: "top-center", className: "abp-toast" },
        );
        return;
      }
      if (gameId === "comet-carnival") {
        // The debit shown at spin start is a stake transaction, not the current Bet amount: label it as an event, top of screen.
        const isWin = label !== "bet";
        const title =
          label === "scatter"
            ? "Scatter credit"
            : label === "cap"
              ? "Win cap"
              : isWin
                ? "Win credited"
                : "Stake placed";
        const sign = label === "bet" || delta < 0 ? "−" : "+";
        toast.custom(
          () => (
            <div className="cc-toast__pill" data-kind={isWin ? "win" : "bet"} role="status">
              <span>{title}</span>
              <strong>
                {sign}
                {abs}
              </strong>
            </div>
          ),
          { duration: isWin ? 1500 : 1000, position: "top-center", className: "cc-toast" },
        );
        return;
      }
      const toastPrefix = MINI_TOAST_PREFIX[gameId];
      if (toastPrefix) {
        const tp = toastPrefix;
        // Mini toast games: the smallest possible readout, one line, transparent wrapper (see .ashfall-toast in ashfall-layout.css).
        const isWin = label !== "bet";
        const sign = label === "bet" || delta < 0 ? "−" : "+";
        toast.custom(
          () => (
            <div className={`${tp}-toast__pill`} data-kind={isWin ? "win" : "bet"} role="status">
              {sign}
              {abs}
            </div>
          ),
          { duration: isWin ? 1200 : 700, position: "top-center", className: `${tp}-toast` },
        );
        return;
      }
      if (label === "bet") {
        toast.custom(
          () => (
            <div
              className="rounded-2xl border px-4 py-2.5 text-center shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
              style={{
                borderColor: theme.colors.rim,
                background: `linear-gradient(135deg, ${theme.colors.accentDeep}, ${theme.colors.menuFrom})`,
                color: theme.colors.accentSoft,
              }}
            >
              <div className="text-[10px] font-black uppercase tracking-[0.18em] opacity-80">
                Bet
              </div>
              <div className="text-sm font-black tabular-nums">−{abs}</div>
            </div>
          ),
          { duration: 1800 },
        );
        return;
      }
      const isWin = label === "win" || label === "scatter";
      const title = label === "scatter" ? "Scatter" : label === "cap" ? "Cap" : "Win";
      const prefix = delta < 0 ? "−" : "+";
      toast.custom(
        () => (
          <div
            className="rounded-2xl border px-4 py-2.5 text-center shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            style={{
              borderColor: theme.colors.rim,
              background: isWin
                ? `linear-gradient(135deg, ${theme.colors.accent} 0%, ${theme.colors.spinTo} 55%, ${theme.colors.accentDeep} 100%)`
                : `linear-gradient(135deg, ${theme.colors.accentDeep}, ${theme.colors.menuFrom})`,
              color: isWin ? "#FFFFFF" : theme.colors.accentSoft,
            }}
          >
            <div className="text-[10px] font-black uppercase tracking-[0.18em] opacity-85">
              {title}
            </div>
            <div className="text-sm font-black tabular-nums">
              {prefix}
              {abs}
            </div>
          </div>
        ),
        { duration: 1800 },
      );
    },
    [theme, gameId],
  );

  /** Abortable wait — respects turbo + skipRef + playback generation / unmount. */
  const wait = useCallback((ms: number, gen: number) => {
    if (skipRef.current) return Promise.resolve();
    const scaled = scaleWaitMs(ms, turboRef.current);
    return new Promise<void>((resolve, reject) => {
      const id = setTimeout(() => {
        timersRef.current.delete(id);
        if (!mountedRef.current || gen !== playbackGen.current) {
          reject(new DOMException("Aborted", "AbortError"));
          return;
        }
        resolve();
      }, scaled);
      timersRef.current.add(id);
    });
  }, []);

  const dismissTriggerModal = useCallback(() => {
    setTriggerModalCount(null);
    triggerModalResolveRef.current?.();
    triggerModalResolveRef.current = null;
  }, []);

  const waitForTriggerModal = useCallback(() => {
    return new Promise<void>((resolve) => {
      triggerModalResolveRef.current = resolve;
    });
  }, []);

  /** Buy feature: drop trigger scatters, glow, then Free Spins modal before spin 1. */
  const playBuyScatterIntro = useCallback(
    async (gen: number, fsCount: number, useAnte: boolean) => {
      setWinningKeys(EMPTY_SET);
      setPayoutByKey(EMPTY_PAY);
      setSpawnedKeys(EMPTY_SET);
      setFallenKeys(EMPTY_SET);
      setFallDistance(EMPTY_FALL);
      setDropTotal(0);
      setTumbleStepWin(0);
      setLastWin(0);
      setWinPopup(null);
      setBanner(null);

      const board = buildBuyScatterIntroBoard(createEngineCtx(cfg, def.board), useAnte);
      const scatterKeys = board.filter((c) => c.sym.scatter).map((c) => c.key);

      setPhase("dropping");
      setSlots(asSlots(board, cells));
      audio.startSpinLoop();
      try {
        await wait(getDropWaitMs(def.board.cols, def.board.rows), gen);
      } catch {
        audio.stopSpinLoop();
        return;
      }
      audio.stopSpinLoop();
      audio.playReelStop(5);
      audio.playScatterTrigger();

      setWinningKeys(new Set(scatterKeys));
      setPhase("glow");
      try {
        await wait(ANIM.buyScatterGlow, gen);
      } catch {
        setWinningKeys(EMPTY_SET);
        setPhase("idle");
        return;
      }

      setWinningKeys(EMPTY_SET);
      setPhase("idle");
      setTriggerModalCount(fsCount);
      // the announcement closes by itself so the first free spin starts automatically (a tap still skips ahead)
      const autoClose = window.setTimeout(dismissTriggerModal, turboRef.current ? 900 : 2400);
      await waitForTriggerModal();
      window.clearTimeout(autoClose);
    },
    [audio, cells, cfg, def.board, wait, dismissTriggerModal, waitForTriggerModal],
  );

  useEffect(() => {
    mountedRef.current = true;
    audio.preload();
    preloadAssets([
      theme.assets.backdrop,
      theme.assets.loadingBg,
      ...Object.values(theme.assets.icons),
    ]);
    void getRealmsEngineConfigFn({ data: { gameId } })
      .then((next) => {
        if (mountedRef.current) setCfg(next);
      })
      .catch(() => {
        /* keep defaults */
      });
    void getRealmsSessionFn({ data: { gameId } })
      .then((session) => {
        if (!mountedRef.current) return;
        setSessionReady(true);
        if (!session.sessionId || session.freeSpinsLeft <= 0) {
          playSessionIdRef.current = null;
          setInFree(false);
          setFreeSpins(0);
          freeSpinsRef.current = 0;
          return;
        }
        playSessionIdRef.current = session.sessionId;
        setInFree(true);
        setFreeSpins(session.freeSpinsLeft);
        setFsSessionWin(session.fsSessionWin);
        freeSpinsRef.current = session.freeSpinsLeft;
        fsSessionRef.current = session.fsSessionWin;
        fsSpinsPlayedRef.current = session.fsSpinsPlayed;
        setFsPlayed(session.fsSpinsPlayed);
        if (session.bet > 0) setBet(session.bet);
        setAnte(session.ante);
        setFsPaused(false);
        setFsSummary(null);
        toast.message(`Resuming ${session.freeSpinsLeft} free spins`);
      })
      .catch((err) => {
        console.error(`[${gameId}] session load failed`, err);
        if (mountedRef.current) setSessionReady(true);
      });
    return () => {
      mountedRef.current = false;
      playbackGen.current += 1;
      clearTrackedTimers();
      audio.stopSpinLoop();
      audio.stopAmbient();
    };
  }, [audio, clearTrackedTimers, gameId, theme]);

  /** Pull latest Superadmin math for local UI (the server reads its own copy). */
  const refreshEngineConfig = useCallback(async () => {
    try {
      const next = await getRealmsEngineConfigFn({ data: { gameId } });
      if (mountedRef.current) setCfg(next);
    } catch {
      /* keep last known */
    }
  }, [gameId]);

  const applySession = useCallback(
    (session: {
      sessionId: string | null;
      freeSpinsLeft: number;
      fsSessionWin: number;
      fsSpinsPlayed: number;
      inFree: boolean;
    }) => {
      playSessionIdRef.current = session.sessionId;
      setInFree(session.inFree);
      setFreeSpins(session.freeSpinsLeft);
      setFsSessionWin(session.fsSessionWin);
      freeSpinsRef.current = session.freeSpinsLeft;
      fsSessionRef.current = session.fsSessionWin;
      fsSpinsPlayedRef.current = session.fsSpinsPlayed;
      setFsPlayed(session.fsSpinsPlayed);
    },
    [],
  );

  const playScript = useCallback(
    async (script: SpinScript, isFree: boolean, gen: number, startBalance: number) => {
      setDropTotal(0);
      setTumbleStepWin(0);
      setWinningKeys(EMPTY_SET);
      setPayoutByKey(EMPTY_PAY);
      setSpawnedKeys(EMPTY_SET);
      setFallenKeys(EMPTY_SET);
      let running = 0;

      const applyRunningToHud = (nextRunning: number, stepWin = 0) => {
        running = +nextRunning.toFixed(2);
        setDropTotal(running);
        setTumbleStepWin(stepWin);
        if (isFree) {
          if (running > 0) setLastWin(+(fsSessionRef.current + running).toFixed(2));
          return;
        }
        // Paid spins only: wallet already had the bet deducted. Credit the same
        // running total the WIN meter shows so balance never drifts from tally.
        setBalanceLocal(+(startBalance + running).toFixed(2));
      };

      if (skipRef.current) {
        const lastStep = script.steps[script.steps.length - 1];
        const finalBoard = lastStep ? lastStep.afterFall : script.initialBoard;
        setSlots(asSlots(finalBoard, cells));
        applyRunningToHud(script.totalWin, script.totalWin);
      } else {
        setPhase("dropping");
        setSlots(asSlots(script.initialBoard, cells));
        audio.startSpinLoop();
        await wait(getDropWaitMs(def.board.cols, def.board.rows), gen);
        audio.stopSpinLoop();
        audio.playReelStop(5);
      }

      for (const step of script.steps) {
        if (gen !== playbackGen.current) break;

        if (skipRef.current) {
          const lastStep = script.steps[script.steps.length - 1];
          const finalBoard = lastStep ? lastStep.afterFall : script.initialBoard;
          setSlots(asSlots(finalBoard, cells));
          setWinningKeys(EMPTY_SET);
          setPayoutByKey(EMPTY_PAY);
          setSpawnedKeys(EMPTY_SET);
          setFallenKeys(EMPTY_SET);
          setFallDistance(EMPTY_FALL);
          applyRunningToHud(script.totalWin, script.totalWin);
          break;
        }

        setSpawnedKeys(EMPTY_SET);
        setFallenKeys(EMPTY_SET);
        setFallDistance(EMPTY_FALL);
        setSlots(asSlots(step.board, cells));
        setWinningKeys(new Set(step.winningKeys));
        const payMap = new Map<string, number>();
        for (const c of step.clusters) {
          const badgeKey = c.keys[0];
          if (badgeKey) payMap.set(badgeKey, c.pay);
        }
        setPayoutByKey(payMap);

        // Credit BEFORE glow so WIN / badge / balance all show the amount
        // during the winning appearance — not after it ends.
        if (step.tumbleWin > 0) {
          applyRunningToHud(running + step.tumbleWin, step.tumbleWin);
          if (!isFree) {
            notifyCashflow(step.tumbleWin, "win");
          }
        }

        setPhase("glow");
        await wait(ANIM.glowDuration, gen);

        setPhase("popping");
        audio.playCascadeTick();
        await wait(getPopWaitMs(step.winningKeys.length), gen);

        setSlots(step.afterPop.length === cells ? step.afterPop : asSlots(step.board, cells));
        setWinningKeys(EMPTY_SET);
        setPayoutByKey(EMPTY_PAY);
        setTumbleStepWin(0);
        await wait(ANIM.holeHold, gen);

        setFallenKeys(new Set(step.fallenKeys));
        setSpawnedKeys(new Set(step.spawnedKeys));
        setFallDistance(step.fallDistance ?? EMPTY_FALL);
        setSlots(asSlots(step.afterFall, cells));
        setPhase("falling");
        await wait(getRefillWaitMs(def.board.cols), gen);
        await wait(ANIM.betweenTumbles, gen);
      }

      // Scatter / pool-cap: remaining difference vs tumble sum. Paid only —
      // FS wallet is credited once at feature end from the server.
      const leftover = +(script.totalWin - running).toFixed(2);
      if (Math.abs(leftover) >= 0.01) {
        applyRunningToHud(script.totalWin, leftover > 0 ? leftover : 0);
        if (!isFree) {
          notifyCashflow(leftover, leftover > 0 ? "scatter" : "cap");
        }
      } else {
        applyRunningToHud(script.totalWin, 0);
      }

      if (gen === playbackGen.current) {
        setPhase("idle");
        setSpawnedKeys(EMPTY_SET);
        setFallenKeys(EMPTY_SET);
        setFallDistance(EMPTY_FALL);
        setTumbleStepWin(0);
      }
      return script;
    },
    [audio, cells, def.board, wait, setBalanceLocal, notifyCashflow],
  );

  const showTotalWin = useCallback(
    (amount: number, opts?: { baseEarn?: number; multiplier?: number }) => {
      if (amount <= 0) return;
      // Abyssal Pearls: the full-screen overlay is for Big Win and above (8x bet, the same tier boundary WinCelebration uses).
      // Smaller wins are shown by the compact top toast and the Last Win meter only. Presentation only; payouts are unaffected.
      if (gameId === "abyssal-pearls" && amount < bet * 8) return;
      setWinPopup({
        amount,
        baseEarn: opts?.baseEarn ?? amount,
        multiplier: opts?.multiplier ?? 1,
      });
      schedule(() => setWinPopup(null), ANIM.winPopupHold);
    },
    [schedule, gameId, bet],
  );

  const dismissFsSummary = useCallback(() => {
    setFsSummary(null);
    fsSpinsPlayedRef.current = 0;
    setFsPlayed(0);
    audio.endFreespins();
  }, [audio]);

  const setMutedState = useCallback(
    (on: boolean) => {
      audio.setMuted(on);
      setMuted(on);
    },
    [audio],
  );

  const toggleMute = useCallback(() => {
    setMutedState(!muted);
  }, [muted, setMutedState]);

  const finishBase = useCallback(
    (
      script: SpinScript,
      session: { sessionId: string | null; freeSpinsLeft: number; inFree: boolean },
    ) => {
      if (script.totalWin > 0) {
        setLastWin(script.totalWin);
        audio.playWin(script.totalWin, totalBet);
      } else {
        setLastWin(0);
      }

      if (session.inFree && session.freeSpinsLeft > 0) {
        audio.playScatterTrigger();
        applySession({
          sessionId: session.sessionId,
          freeSpinsLeft: session.freeSpinsLeft,
          fsSessionWin: 0,
          fsSpinsPlayed: 0,
          inFree: true,
        });
        setLastWin(0);
        setBanner(`${session.freeSpinsLeft} FREE SPINS!`);
        setTriggerModalCount(session.freeSpinsLeft);
        schedule(() => setBanner(null), ANIM.bannerHold);
      } else if (script.totalWin > 0) {
        showTotalWin(script.totalWin, {
          baseEarn: script.rawWin,
          multiplier: script.displayMult,
        });
      }
    },
    [applySession, audio, schedule, showTotalWin, totalBet],
  );

  const spin = useCallback(
    async (asFree = false) => {
      if (busyRef.current) return;
      // Claim the spin synchronously. The session lookup below is async; without this claim a rapid double-tap
      // passes the guard more than once and places several wagers.
      busyRef.current = true;

      // Prefer free-spin path whenever local OR server still has FS left.
      // (inFree state can desync after HMR / modal / skip — freeSpinsRef is source of truth.)
      let preferFree = asFree || freeSpinsRef.current > 0;

      if (!preferFree || (preferFree && !playSessionIdRef.current)) {
        try {
          const session = await getRealmsSessionFn({ data: { gameId } });
          if (session.sessionId && session.freeSpinsLeft > 0) {
            applySession({
              sessionId: session.sessionId,
              freeSpinsLeft: session.freeSpinsLeft,
              fsSessionWin: session.fsSessionWin,
              fsSpinsPlayed: session.fsSpinsPlayed,
              inFree: true,
            });
            preferFree = true;
          } else if (!session.sessionId || session.freeSpinsLeft <= 0) {
            playSessionIdRef.current = null;
            if (freeSpinsRef.current > 0 || inFree) {
              setInFree(false);
              setFreeSpins(0);
              freeSpinsRef.current = 0;
            }
            preferFree = false;
          }
        } catch {
          /* keep local flags */
        }
      }

      const isFree = preferFree && freeSpinsRef.current > 0 && !!playSessionIdRef.current;
      if (preferFree && !isFree) {
        toast.error("Free spin session expired — refresh and try again");
        setInFree(false);
        setFreeSpins(0);
        freeSpinsRef.current = 0;
        playSessionIdRef.current = null;
        setAutoSpin(false);
        busyRef.current = false;
        return;
      }

      const cost = isFree ? 0 : totalBet;

      if (!isFree && balance < cost) {
        toast.error("Insufficient balance");
        setAutoSpin(false);
        busyRef.current = false;
        return;
      }

      const gen = ++playbackGen.current;
      busyRef.current = true;
      skipRef.current = false;
      setBanner(null);
      setWinPopup(null);
      setLastWin(0);
      let recoveredToFree = false;

      try {
        audio.startSpinLoop();

        if (!isFree) {
          setBalanceLocal(balance - cost);
          notifyCashflow(-cost, "bet");
        }

        await refreshEngineConfig();

        let settled: Awaited<ReturnType<typeof realmsSpinFn>>;
        if (isFree) {
          const sessionId = playSessionIdRef.current;
          if (!sessionId) {
            toast.error("Free spin session expired — refresh and try again");
            setAutoSpin(false);
            return;
          }
          settled = await realmsFreeSpinFn({ data: { gameId, sessionId } });
        } else {
          settled = await realmsSpinFn({ data: { gameId, bet, ante } });
          setDropTotal(0);
        }

        void refreshJackpot();
        applySession(settled.session);

        const script = await playScript(
          settled.script,
          isFree,
          gen,
          isFree ? balance : balance - cost,
        );
        if (gen !== playbackGen.current || !mountedRef.current) return;

        if (isFree) {
          setFsSessionWin(settled.session.fsSessionWin);
          setLastWin(settled.session.fsSessionWin || settled.fsPayout?.amount || 0);
          fsSessionRef.current = settled.session.fsSessionWin;
          fsSpinsPlayedRef.current = settled.session.fsSpinsPlayed;
          setFsPlayed(settled.session.fsSpinsPlayed);

          if (script.retriggerSpins > 0 && settled.session.inFree) {
            audio.playScatterTrigger();
            setBanner(`+${script.retriggerSpins} FREE SPINS!`);
            schedule(() => setBanner(null), ANIM.bannerHold);
          }

          if (settled.fsPayout) {
            setInFree(false);
            setFreeSpins(0);
            freeSpinsRef.current = 0;
            playSessionIdRef.current = null;
            setLastWin(settled.fsPayout.amount);
            setFsSummary({
              amount: settled.fsPayout.amount,
              baseEarn: settled.fsPayout.baseEarn,
              multiplier: settled.fsPayout.multiplier,
              spinsPlayed: settled.fsPayout.spinsPlayed,
            });
            setFsSessionWin(0);
            fsSessionRef.current = 0;
            if (settled.fsPayout.amount > 0) {
              notifyCashflow(settled.fsPayout.amount, "win");
              showTotalWin(settled.fsPayout.amount, {
                baseEarn: settled.fsPayout.baseEarn,
                multiplier: settled.fsPayout.multiplier,
              });
            }
          }
        } else {
          finishBase(script, settled.session);
        }

        if (gen === playbackGen.current && mountedRef.current) {
          if (!isFree || settled.fsPayout) {
            setBalanceLocal(settled.balance);
          }
        }
      } catch (err) {
        if (!isFree) {
          setBalanceLocal(balance);
        }
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          const msg = err instanceof Error ? err.message : "Spin failed — try again";
          // Server still has open FS — restore and continue as free spins
          if (/finish free spins/i.test(msg)) {
            try {
              const session = await getRealmsSessionFn({ data: { gameId } });
              if (session.sessionId && session.freeSpinsLeft > 0) {
                applySession({
                  sessionId: session.sessionId,
                  freeSpinsLeft: session.freeSpinsLeft,
                  fsSessionWin: session.fsSessionWin,
                  fsSpinsPlayed: session.fsSpinsPlayed,
                  inFree: true,
                });
                toast.message(`Resuming ${session.freeSpinsLeft} free spins`);
                recoveredToFree = true;
                busyRef.current = false;
                skipRef.current = false;
                if (mountedRef.current) setPhase("idle");
                void spin(true);
                return;
              }
            } catch {
              /* fall through */
            }
          }
          console.error(`[${gameId}] spin failed`, err);
          toast.error(msg);
          setAutoSpin(false);
        }
      } finally {
        if (!recoveredToFree && gen === playbackGen.current) {
          busyRef.current = false;
          skipRef.current = false;
          if (mountedRef.current) setPhase("idle");
        }
      }
    },
    [
      ante,
      applySession,
      audio,
      balance,
      bet,
      finishBase,
      gameId,
      inFree,
      notifyCashflow,
      playScript,
      refreshEngineConfig,
      refreshJackpot,
      schedule,
      setBalanceLocal,
      showTotalWin,
      totalBet,
    ],
  );

  spinRef.current = spin;

  const openBuyFeature = useCallback(() => {
    if (busyRef.current || phase !== "idle" || inFree) return;
    audio.playUiClick();
    setBuyOpen(true);
  }, [audio, inFree, phase]);

  const buyFeature = useCallback(
    async (buyBet: number, quantity: number) => {
      if (busyRef.current || phase !== "idle") return;
      const cost = buyBonusTotal(buyBet, buyPricePerSpin(quantity), quantity);
      if (balance < cost) {
        toast.error("Insufficient balance");
        return;
      }

      // Claim synchronously: the purchase below is awaited, so a rapid double-tap on Buy would otherwise buy twice.
      busyRef.current = true;
      setBuyOpen(false);

      setBuyPresenting(true);
      setBet(buyBet);
      try {
        const bought = await realmsBuyFeatureFn({
          data: { gameId, bet: buyBet, quantity },
        });
        setBalanceLocal(bought.balance);
        void refreshJackpot();
        applySession(bought.session);
        const fsCount = bought.session.freeSpinsLeft || quantity;

        setFsSummary(null);
        setFsPaused(false);

        const gen = ++playbackGen.current;
        busyRef.current = true;
        try {
          await playBuyScatterIntro(gen, fsCount, false);
        } catch {
          dismissTriggerModal();
        } finally {
          setBuyPresenting(false);
          if (gen === playbackGen.current) {
            busyRef.current = false;
            if (mountedRef.current) setPhase("idle");
          }
        }
        // First free spin starts via the auto-chain once the modal closes.
      } catch (err) {
        busyRef.current = false;
        toast.error(err instanceof Error ? err.message : "Buy feature failed");
        setBuyPresenting(false);
      }
    },
    [
      applySession,
      balance,
      buyPricePerSpin,
      dismissTriggerModal,
      gameId,
      phase,
      playBuyScatterIntro,
      refreshJackpot,
      setBalanceLocal,
    ],
  );

  const nudgeBet = useCallback(
    (dir: -1 | 1) => {
      if (busy) return;
      const i = betIndex(bet);
      const next = BET_STEPS[i + dir];
      if (next != null) setBet(next);
    },
    [bet, busy],
  );

  // Auto / free-spin chain — always invoke latest spin via ref (no stale closures).
  useEffect(() => {
    if (busyRef.current || busy) return;
    if (
      winPopup ||
      fsSummary ||
      buyOpen ||
      infoOpen ||
      autoSpinModalOpen ||
      betModalOpen ||
      triggerModalCount != null
    )
      return;

    const spinGap = getAutoSpinGapMs(turbo, autoSpinConfig?.spinWithoutReels);

    if (inFree && freeSpins > 0 && !fsPaused) {
      const t = setTimeout(() => {
        void spinRef.current(true);
      }, spinGap);
      return () => clearTimeout(t);
    }

    if (autoSpin && !inFree) {
      if (typeof remainingAutoSpins === "number" && remainingAutoSpins <= 0) {
        setAutoSpin(false);
        setAutoSpinConfig(null);
        return;
      }

      if (autoSpinConfig?.stopOnAnyWin && lastWin > 0) {
        setAutoSpin(false);
        setAutoSpinConfig(null);
        toast.info("Auto Spin stopped: Win achieved");
        return;
      }

      if (autoSpinConfig?.singleWinExceeds && lastWin >= autoSpinConfig.singleWinExceeds) {
        setAutoSpin(false);
        setAutoSpinConfig(null);
        toast.info(`Auto Spin stopped: Win exceeds ₱${autoSpinConfig.singleWinExceeds.toFixed(2)}`);
        return;
      }

      if (
        autoSpinConfig?.balanceIncreaseBy &&
        balance - startBalance.current >= autoSpinConfig.balanceIncreaseBy
      ) {
        setAutoSpin(false);
        setAutoSpinConfig(null);
        toast.info(
          `Auto Spin stopped: Balance increased by ₱${autoSpinConfig.balanceIncreaseBy.toFixed(2)}`,
        );
        return;
      }

      if (
        autoSpinConfig?.balanceDecreaseBy &&
        startBalance.current - balance >= autoSpinConfig.balanceDecreaseBy
      ) {
        setAutoSpin(false);
        setAutoSpinConfig(null);
        toast.info(
          `Auto Spin stopped: Balance decreased by ₱${autoSpinConfig.balanceDecreaseBy.toFixed(2)}`,
        );
        return;
      }

      if (typeof remainingAutoSpins === "number") {
        setRemainingAutoSpins((prev) => (typeof prev === "number" ? prev - 1 : prev));
      }

      const t = setTimeout(() => {
        void spinRef.current(false);
      }, spinGap);
      return () => clearTimeout(t);
    }
  }, [
    autoSpin,
    autoSpinConfig,
    autoSpinModalOpen,
    balance,
    busy,
    fsSummary,
    buyOpen,
    infoOpen,
    winPopup,
    inFree,
    freeSpins,
    lastWin,
    triggerModalCount,
    buyPresenting,
    fsPaused,
    turbo,
  ]);

  const DeckComponent =
    gameId === "comet-carnival"
      ? CosmicControls
      : gameId === "lighthouse-loot"
        ? CaptainConsole
        : gameId === "moonjelly-bay"
          ? MoonjellyPod
          : gameId === "starfall-sanctum"
            ? ObservatoryConsole
            : SlotControlDeck;

  const displayWin = dropTotal > 0 ? dropTotal : inFree ? fsSessionWin : lastWin;
  const showTumbleBadge = tumbleStepWin > 0 && (phase === "glow" || phase === "popping");

  return (
    <div
      className="relative flex h-full min-h-0 w-full max-w-[100vw] flex-col overflow-hidden select-none"
      style={themeVars}
      data-realms-game={gameId}
    >
      <img
        src={theme.assets.backdrop}
        alt=""
        className="absolute inset-0 size-full object-cover"
        aria-hidden
        decoding="async"
        fetchPriority="high"
      />

      <button
        type="button"
        onClick={toggleMute}
        className="absolute right-2 top-[max(0.4rem,env(safe-area-inset-top))] z-30 grid size-9 place-items-center rounded-full border bg-black/55 backdrop-blur-sm hover:brightness-125"
        style={{
          borderColor: "var(--p-mute-border)",
          color: "var(--p-mute-text)",
        }}
        aria-label={muted ? "Unmute" : "Mute"}
        title={muted ? "Unmute" : "Mute"}
      >
        {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
      </button>

      {/* Playfield — sit above Android 3-button nav (safe-area is often 0 there) */}
      <div className="realms-playfield relative z-10 flex min-h-0 flex-1 flex-col px-1.5 pt-[max(0.25rem,env(safe-area-inset-top))] pb-[max(3.25rem,env(safe-area-inset-bottom))] sm:items-center sm:justify-center sm:px-3 sm:py-2 sm:pb-2">
        <div className="mx-auto flex h-full min-h-0 w-full max-w-[840px] flex-col">
          {gameId === "comet-carnival" && <CometIdentity name={def.name} />}
          {/* Board well — hug the grid (no tall empty temple box) */}
          <div className="realms-stage relative flex min-h-0 w-full flex-1 items-center justify-center">
            <div
              className="realms-well relative flex max-h-full max-w-full flex-col overflow-hidden rounded-[1.25rem] p-1.5 sm:rounded-2xl sm:p-2"
              style={{
                width: "fit-content",
                height: "fit-content",
                background:
                  "linear-gradient(180deg, var(--p-well-top) 0%, var(--p-well-bottom) 100%)",
                boxShadow:
                  "inset 0 0 0 1.5px var(--p-rim), inset 0 0 40px rgba(0,0,0,0.35), 0 12px 36px rgba(0,0,0,0.45)",
              }}
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-0 h-16"
                style={{
                  background:
                    "radial-gradient(ellipse at 50% 0%, var(--p-top-glow) 0%, transparent 70%)",
                }}
                aria-hidden
              />

              <div className="relative z-10 flex max-h-full max-w-full items-center justify-center">
                {showTumbleBadge && (
                  <div className="pointer-events-none absolute left-1/2 top-1 z-20 -translate-x-1/2">
                    <div
                      className="rounded-full border-2 px-4 py-1.5 text-center shadow-[0_0_20px_var(--p-spin-shadow)]"
                      style={{
                        borderColor: "var(--p-tumble-border)",
                        background:
                          "linear-gradient(180deg, var(--p-tumble-from) 0%, var(--p-tumble-to) 100%)",
                      }}
                    >
                      <div
                        className="text-[10px] font-black uppercase tracking-[0.18em]"
                        style={{ color: "var(--p-accent-soft)" }}
                      >
                        Tumble Win
                      </div>
                      <div
                        className="text-lg font-black leading-none tabular-nums sm:text-xl"
                        style={{ color: "var(--p-tumble-text)" }}
                      >
                        {formatMoney(tumbleStepWin, { signed: true })}
                      </div>
                    </div>
                  </div>
                )}

                <ReelGrid
                  cols={def.board.cols}
                  rows={def.board.rows}
                  art={art}
                  visuals={reelVisuals}
                />
              </div>
            </div>
          </div>

          {/* Buy feature — compact on phones so the spin row stays on-screen */}

          {/* HUD — compact on Android so Spin sits above the system nav */}
          <DeckComponent
            gameId={gameId}
            bet={totalBet}
            win={displayWin}
            balance={balance}
            busy={busy}
            turbo={turbo}
            autoSpin={autoSpin}
            inFree={inFree && triggerModalCount == null && !buyPresenting}
            freeSpins={freeSpins}
            freeSpinsProgress={
              inFree && triggerModalCount == null && !buyPresenting
                ? freeSpinsProgress(fsPlayed, freeSpins, busy)
                : null
            }
            freeSpinsPaused={fsPaused}
            autoRemaining={remainingAutoSpins}
            spinDisabled={!sessionReady || (!busy && !autoSpin && inFree && freeSpins === 0)}
            onSpin={() => {
              if (busy) {
                skipRef.current = true;
                if (inFree || freeSpins > 0) setFsPaused(true);
              } else if (autoSpin) {
                setAutoSpin(false);
                setAutoSpinConfig(null);
              } else if (inFree || freeSpins > 0) {
                setFsPaused(false);
                audio.playUiClick();
                void spin(true);
              } else {
                audio.playUiClick();
                void spin(false);
              }
            }}
            onInfo={() => {
              audio.playUiClick();
              setInfoOpen(true);
            }}
            onDecreaseBet={() => nudgeBet(-1)}
            onIncreaseBet={() => nudgeBet(1)}
            onSelectBet={() => setBetModalOpen(true)}
            onTurbo={() => setTurbo((v) => !v)}
            onAuto={() => {
              if (busy || autoSpin || inFree) {
                setAutoSpin(false);
                setAutoSpinConfig(null);
                skipRef.current = true;
                if (inFree) setFsPaused(true);
              } else {
                setAutoSpinModalOpen(true);
              }
            }}
            buyFeature={
              !inFree
                ? { price: buyCost, disabled: busy || !sessionReady, onClick: openBuyFeature }
                : undefined
            }
          />
        </div>
      </div>

      <AnimatePresence>
        {autoSpinModalOpen && (
          <AutoSpinModal
            bet={totalBet}
            onClose={() => setAutoSpinModalOpen(false)}
            onStart={(options) => {
              setAutoSpinConfig(options);
              setRemainingAutoSpins(options.spinCount);
              startBalance.current = balance;
              if (options.spinWithoutReels) {
                setTurbo(true);
              }
              setAutoSpinModalOpen(false);
              setAutoSpin(true);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {infoOpen && (
          <PaytableModal
            def={def}
            cfg={cfg}
            art={art}
            bet={totalBet}
            onClose={() => setInfoOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {betModalOpen && (
          <BetSelectModal
            currentBet={bet}
            onSelectBet={(newBet) => setBet(newBet)}
            onClose={() => setBetModalOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {buyOpen && (
          <BuyFeatureModal
            balance={balance}
            bet={bet}
            pricePerSpin={buyPricePerSpin}
            maxQuantity={realmsBuyMaxQuantity(cfg)}
            cfg={cfg}
            def={def}
            backdropSrc={theme.assets.backdrop}
            scatterSrc={art.scatter.src}
            onCancel={() => setBuyOpen(false)}
            onConfirm={(buyBet, quantity) => {
              audio.playUiClick();
              void buyFeature(buyBet, quantity);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {fsSummary && (
          <FreeSpinsCongrats
            amount={fsSummary.amount}
            baseEarn={fsSummary.baseEarn}
            multiplier={fsSummary.multiplier}
            spinsPlayed={fsSummary.spinsPlayed}
            onContinue={dismissFsSummary}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {winPopup && !fsSummary && (
          <WinCelebration
            amount={winPopup.amount}
            bet={bet}
            baseEarn={winPopup.baseEarn}
            multiplier={winPopup.multiplier}
            onDismiss={() => setWinPopup(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {triggerModalCount != null && (
          <FreeSpinsTriggerModal
            count={triggerModalCount}
            scatterSrc={art.scatter.src}
            scatterName={def.scatter.name}
            onClose={dismissTriggerModal}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {banner && !winPopup && !fsSummary && !triggerModalCount && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center pointer-events-none animate-in fade-in zoom-in duration-300">
            <div
              className="rounded-2xl border-4 border-white px-10 py-5 text-center shadow-2xl"
              style={{
                background:
                  "linear-gradient(180deg, var(--p-spin-from) 0%, var(--p-spin-mid) 100%)",
              }}
            >
              <h2 className="mb-2 font-black uppercase tracking-widest text-white drop-shadow-md sm:text-lg">
                {banner}
              </h2>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
