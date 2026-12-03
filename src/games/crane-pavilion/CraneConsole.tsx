import { useState } from "react";
import { ChevronDown, Info, Repeat2, Settings2, Square, Sun, Sunrise, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Crane Pavilion presentation only. Realms owns the state, wager guards and every callback. */
export function CraneConsole(p: SlotControlDeckProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const canStop =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const spinLabel = p.busy
    ? p.supportsSkip === false
      ? "Rising"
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
      className="cra-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="cra-ledger">
        <div className="cra-meter" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="cra-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="cra-orbit">
        <div className="cra-side cra-side--left">
          <button
            type="button"
            className="cra-bet"
            aria-label="Select Bet Amount"
            disabled={p.busy || !p.onSelectBet}
            onClick={p.onSelectBet}
          >
            <span>
              Bet <ChevronDown size={13} aria-hidden="true" />
            </span>
            <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
          </button>
          <button
            type="button"
            className="cra-auto"
            aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
            aria-pressed={p.autoSpin}
            onClick={p.onAuto}
          >
            {canStop ? <Square size={16} /> : <Repeat2 size={20} />}
            <span>{canStop ? "Stop" : "Auto"}</span>
          </button>
        </div>

        <button
          type="button"
          className="cra-spin"
          aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
          disabled={p.spinDisabled}
          onClick={p.onSpin}
          data-active={p.busy || p.autoSpin}
        >
          {p.autoSpin && !p.busy ? (
            <Square size={26} fill="currentColor" />
          ) : (
            <Sun size={36} strokeWidth={1.6} />
          )}
          <span>{spinLabel}</span>
        </button>

        <div className="cra-side cra-side--right">
          <button
            type="button"
            className="cra-bonus"
            disabled={!p.buyFeature || p.buyFeature.disabled}
            onClick={p.buyFeature?.onClick}
          >
            <span>
              <Sunrise size={14} aria-hidden="true" /> {p.inFree ? "Free" : "Bonus"}
            </span>
            <strong>
              {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
            </strong>
          </button>
          <button
            type="button"
            className="cra-settings-toggle"
            aria-label="Game settings"
            data-turbo={p.turbo ? "on" : "off"}
            aria-expanded={settingsOpen}
            aria-controls="cra-settings"
            onClick={() => setSettingsOpen((v) => !v)}
          >
            <Settings2 size={19} />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {settingsOpen && (
        <div
          className="cra-settings"
          id="cra-settings"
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
