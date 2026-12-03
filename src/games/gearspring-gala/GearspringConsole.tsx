import { Cog, Info, Minus, Plus, Repeat2, Sparkles, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Gearspring Gala presentation only. Realms owns the state, wager guards and every callback. */
export function GearspringConsole(p: SlotControlDeckProps) {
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
  const state =
    p.spinDisabled && !p.busy
      ? "disabled"
      : p.busy
        ? "busy"
        : p.autoSpin
          ? "auto"
          : p.inFree
            ? "free"
            : "idle";
  const progress = p.freeSpinsProgress
    ? `${p.freeSpinsProgress.current}/${p.freeSpinsProgress.total}`
    : `${p.freeSpins ?? 0} left`;

  return (
    <section
      className="gs-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="gs-ledger">
        <div className="gs-plate" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="gs-plate" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="gs-dial">
        <button
          type="button"
          className="gs-knob gs-turbo"
          aria-label="Turbo Fast Mode"
          aria-pressed={p.turbo}
          data-turbo={p.turbo ? "on" : "off"}
          onClick={p.onTurbo}
        >
          <Zap size={20} />
          <span>Turbo</span>
        </button>

        <button
          type="button"
          className="gs-spin"
          aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
          disabled={p.spinDisabled}
          onClick={p.onSpin}
          data-state={state}
        >
          {p.autoSpin && !p.busy ? (
            <Square size={24} fill="currentColor" />
          ) : (
            <Cog size={34} strokeWidth={1.7} />
          )}
          <span>{spinLabel}</span>
        </button>

        <button
          type="button"
          className="gs-knob gs-auto"
          aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
          aria-pressed={p.autoSpin}
          onClick={p.onAuto}
        >
          {canStop ? <Square size={17} fill="currentColor" /> : <Repeat2 size={21} />}
          <span>{canStop ? "Stop" : "Auto"}</span>
        </button>
      </div>

      <div className="gs-bet">
        <button
          type="button"
          className="gs-step"
          aria-label="Decrease Bet"
          disabled={p.busy}
          onClick={p.onDecreaseBet}
        >
          <Minus size={20} />
        </button>
        <button
          type="button"
          className="gs-bet__value"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
        </button>
        <button
          type="button"
          className="gs-step"
          aria-label="Increase Bet"
          disabled={p.busy}
          onClick={p.onIncreaseBet}
        >
          <Plus size={20} />
        </button>
        <button
          type="button"
          className="gs-bonus"
          aria-label="Buy Bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <Sparkles size={15} />
          <span>{p.inFree ? "Free" : "Bonus"}</span>
          <strong>
            {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
          </strong>
        </button>
        <button type="button" className="gs-info" aria-label="Paytable Info" onClick={p.onInfo}>
          <Info size={20} />
        </button>
      </div>
    </section>
  );
}
