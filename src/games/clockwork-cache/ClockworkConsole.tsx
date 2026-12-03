import { useState } from "react";
import { Cog, Info, Repeat2, Settings2, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Odometer readout: one inline cell per character. Plain text stays intact for copy/innerText. */
function Odo({ text, label }: { text: string; label: string }) {
  return (
    <strong title={text} role="img" aria-label={`${label} ${text}`}>
      {[...text].map((c, i) => (
        <i key={i} aria-hidden="true" data-d={/\d/.test(c) ? "" : undefined}>
          {c}
        </i>
      ))}
    </strong>
  );
}

/** Clockwork Cache presentation only. Realms owns the state, wager guards and every callback. */
export function ClockworkConsole(p: SlotControlDeckProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const canStop =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const spinLabel = p.busy
    ? p.supportsSkip === false
      ? "Winding"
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
      className="cw-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <button
        type="button"
        className="cw-spin"
        aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
        disabled={p.spinDisabled}
        onClick={p.onSpin}
        data-active={p.busy || p.autoSpin}
      >
        {p.autoSpin && !p.busy ? <Square size={24} fill="currentColor" /> : <Cog size={32} />}
        <span>{spinLabel}</span>
      </button>

      <div className="cw-keys">
        <button
          type="button"
          className="cw-key cw-bet"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
        </button>
        <button
          type="button"
          className="cw-key cw-bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <span>{p.inFree ? "Free spins" : "Buy bonus"}</span>
          <strong>
            {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
          </strong>
        </button>
        <button
          type="button"
          className="cw-key cw-auto"
          aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
          aria-pressed={p.autoSpin}
          onClick={p.onAuto}
        >
          {canStop ? <Square size={18} /> : <Repeat2 size={22} />}
          <span>{canStop ? "Stop" : "Auto"}</span>
        </button>
        <button
          type="button"
          className="cw-key cw-settings-toggle"
          aria-label="Game settings"
          data-turbo={p.turbo ? "on" : "off"}
          aria-expanded={settingsOpen}
          aria-controls="cw-settings"
          onClick={() => setSettingsOpen((v) => !v)}
        >
          <Settings2 size={22} />
          <span>Settings</span>
        </button>
      </div>

      <div className="cw-ledger">
        <div className="cw-meter" data-meter="balance">
          <span>Balance</span>
          <Odo text={formatMoney(p.balance)} label="Balance" />
        </div>
        <div className="cw-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <Odo text={formatMoney(p.win)} label="Win" />
        </div>
      </div>

      {settingsOpen && (
        <div
          className="cw-settings"
          id="cw-settings"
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
