import { useState } from "react";
import { ChevronDown, Fish, Info, Orbit, Repeat2, Settings2, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Cosmic Koi presentation only. Realms owns the state, wager guards and every callback. */
export function KoiConsole(p: SlotControlDeckProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const canStop =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const spinLabel = p.busy
    ? p.supportsSkip === false
      ? "Swimming"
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
      className="koi-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="koi-ledger">
        <div className="koi-meter" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="koi-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="koi-row koi-row--top">
        <button
          type="button"
          className="koi-bet"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="koi-bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <Orbit size={22} strokeWidth={1.7} />
          <span>
            {p.inFree ? "Free spins" : "Buy bonus"}
            <strong>
              {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
            </strong>
          </span>
        </button>
      </div>

      <div className="koi-row koi-row--main">
        <div className="koi-stack">
          <button
            type="button"
            className="koi-auto"
            aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
            aria-pressed={p.autoSpin}
            onClick={p.onAuto}
          >
            {canStop ? <Square size={17} /> : <Repeat2 size={21} />}
            <span>{canStop ? "Stop" : "Auto"}</span>
          </button>
          <button
            type="button"
            className="koi-settings-toggle"
            aria-label="Game settings"
            data-turbo={p.turbo ? "on" : "off"}
            aria-expanded={settingsOpen}
            aria-controls="koi-settings"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <Settings2 size={20} />
            <span>Settings</span>
          </button>
        </div>
        <button
          type="button"
          className="koi-spin"
          aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
          disabled={p.spinDisabled}
          onClick={p.onSpin}
          data-active={p.busy || p.autoSpin}
        >
          {p.autoSpin && !p.busy ? (
            <Square size={28} fill="currentColor" />
          ) : (
            <Fish size={40} strokeWidth={1.6} />
          )}
          <span>{spinLabel}</span>
        </button>
      </div>

      {settingsOpen && (
        <div
          className="koi-settings"
          id="koi-settings"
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
