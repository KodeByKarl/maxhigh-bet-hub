import { useState } from "react";
import { ChevronDown, Flame, Info, Repeat2, Settings2, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Ashfall presentation only. Realms owns the state, wager guards and every callback. */
export function AshfallConsole(p: SlotControlDeckProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  const status = p.inFree
    ? `Free spins · ${progress}${p.freeSpinsPaused ? " · paused" : ""}`
    : p.autoSpin
      ? `Auto spin · ${p.autoRemaining === "infinity" ? "∞" : (p.autoRemaining ?? "")} remaining`
      : p.busy
        ? "The embers are turning"
        : "Ready to ignite";

  return (
    <section
      className="ashfall-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="ashfall-ledger">
        <div className="ashfall-meter" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="ashfall-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="ashfall-bet" role="group" aria-label="Bet amount">
        <button
          type="button"
          className="ashfall-bet__value"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Total bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="ashfall-ignition">
        <button
          type="button"
          className="ashfall-spin"
          aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
          disabled={p.spinDisabled}
          onClick={p.onSpin}
          data-active={p.busy || p.autoSpin}
        >
          {p.autoSpin && !p.busy ? (
            <Square size={33} fill="currentColor" />
          ) : (
            <Flame size={43} strokeWidth={1.5} />
          )}
          <span>{spinLabel}</span>
        </button>
      </div>

      <div className="ashfall-modes">
        <button
          type="button"
          aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
          aria-pressed={p.autoSpin}
          onClick={p.onAuto}
        >
          {canStop ? <Square size={16} /> : <Repeat2 size={18} />}
          <span>{canStop ? "Stop" : "Auto spin"}</span>
          <i aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className="ashfall-bonus"
        disabled={!p.buyFeature || p.buyFeature.disabled}
        onClick={p.buyFeature?.onClick}
      >
        <Flame size={21} strokeWidth={1.5} />
        <span>
          {p.inFree ? "Free spins" : "Buy bonus"}
          <strong>
            {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
          </strong>
        </span>
      </button>

      <footer className="ashfall-status">
        <span role="status" aria-live="polite">
          <i aria-hidden="true" />
          {status}
        </span>
        <button
          type="button"
          className="ashfall-settings-toggle"
          aria-label="Game settings"
          data-turbo={p.turbo ? "on" : "off"}
          aria-expanded={settingsOpen}
          aria-controls="ashfall-settings"
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <Settings2 size={18} />
        </button>
      </footer>
      {settingsOpen && (
        <div
          className="ashfall-settings"
          id="ashfall-settings"
          role="group"
          aria-label="Game settings options"
        >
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
