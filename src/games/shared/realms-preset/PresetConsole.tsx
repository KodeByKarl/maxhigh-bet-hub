import { useState } from "react";
import {
  Bird,
  BookOpen,
  ChevronDown,
  Cog,
  Eye,
  Factory,
  Feather,
  FlaskConical,
  Flower2,
  Gem,
  Hammer,
  Info,
  Leaf,
  Moon,
  Orbit,
  Repeat2,
  Rocket,
  ScrollText,
  Settings2,
  Ship,
  Snowflake,
  Sparkles,
  Square,
  Star,
  Sun,
  Swords,
  Telescope,
  Umbrella,
  Wind,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";
import { REALMS_PRESETS } from "./presets";

const ICONS: Record<string, LucideIcon> = {
  Bird,
  BookOpen,
  Cog,
  Eye,
  Factory,
  Feather,
  FlaskConical,
  Flower2,
  Gem,
  Hammer,
  Leaf,
  Moon,
  Orbit,
  Rocket,
  ScrollText,
  Ship,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Swords,
  Telescope,
  Umbrella,
  Wind,
  Zap,
};

/**
 * Shared presentation console for the Realms games. Flat DOM (ledger, bet, bonus, auto, settings, spin): realms-preset.css places
 * the parts per `data-v` variant, so every game keeps the same tested wiring and only its arrangement and look change.
 * Presentation only: Realms owns the state, wager guards and every callback.
 */
export function PresetConsole(p: SlotControlDeckProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const preset = REALMS_PRESETS[p.gameId ?? ""];
  const SpinIcon = ICONS[preset?.icon ?? "Sparkles"] ?? Sparkles;
  const canStop =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const spinLabel = p.busy
    ? p.supportsSkip === false
      ? "Spinning"
      : "Skip"
    : p.autoSpin
      ? "Stop auto"
      : p.inFree
        ? "Free spin"
        : "Spin";
  const progress = p.freeSpinsProgress
    ? `${p.freeSpinsProgress.current}/${p.freeSpinsProgress.total}`
    : `${p.freeSpins ?? 0} left`;

  return (
    <section
      className="rp-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="rp-meter rp-bal" data-meter="balance">
        <span>Balance</span>
        <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
      </div>
      <div className="rp-meter rp-win" data-meter="win" data-winning={p.win > 0}>
        <span>{p.busy ? "Round win" : "Last win"}</span>
        <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
      </div>

      <button
        type="button"
        className="rp-bet"
        aria-label="Select Bet Amount"
        disabled={p.busy || !p.onSelectBet}
        onClick={p.onSelectBet}
      >
        <span>Bet</span>
        <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
        <ChevronDown size={15} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="rp-bonus"
        disabled={!p.buyFeature || p.buyFeature.disabled}
        onClick={p.buyFeature?.onClick}
      >
        <Gem size={20} aria-hidden="true" />
        <span>{p.inFree ? "Free spins" : "Buy bonus"}</span>
        <strong>
          {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
        </strong>
      </button>

      <button
        type="button"
        className="rp-auto"
        aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
        aria-pressed={p.autoSpin}
        onClick={p.onAuto}
      >
        {canStop ? <Square size={17} /> : <Repeat2 size={21} />}
        <span>{canStop ? "Stop" : "Auto"}</span>
      </button>

      <button
        type="button"
        className="rp-set"
        aria-label="Game settings"
        data-turbo={p.turbo ? "on" : "off"}
        aria-expanded={settingsOpen}
        aria-controls="rp-settings"
        onClick={() => setSettingsOpen((v) => !v)}
      >
        <Settings2 size={21} />
        <span>Settings</span>
      </button>

      <button
        type="button"
        className="rp-spin"
        aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
        disabled={p.spinDisabled}
        onClick={p.onSpin}
        data-active={p.busy || p.autoSpin}
      >
        {p.autoSpin && !p.busy ? (
          <Square size={28} fill="currentColor" />
        ) : (
          <SpinIcon size={36} strokeWidth={1.7} />
        )}
        <span>{spinLabel}</span>
      </button>

      {settingsOpen && (
        <div className="rp-pop" id="rp-settings" role="group" aria-label="Game settings options">
          <button
            type="button"
            aria-label="Turbo Fast Mode"
            aria-pressed={p.turbo}
            onClick={() => {
              p.onTurbo();
              setSettingsOpen(false);
            }}
          >
            <Zap size={18} />
            <span>Turbo</span>
            <strong>{p.turbo ? "On" : "Off"}</strong>
          </button>
          <button
            type="button"
            aria-label="Paytable Info"
            onClick={() => {
              setSettingsOpen(false);
              p.onInfo?.();
            }}
          >
            <Info size={18} />
            <span>Rules & paytable</span>
          </button>
        </div>
      )}
    </section>
  );
}
