import { Gem, Info, Minus, Plus, Repeat2, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Glacier Glyphs presentation only. Realms owns the state, wager guards and every callback. */
export function GlyphConsole(p: SlotControlDeckProps) {
  const canStop =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const spinLabel = p.busy
    ? p.supportsSkip === false
      ? "Frozen"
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
      className="gg-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="gg-ledger">
        <div className="gg-meter" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="gg-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="gg-bet">
        <button
          type="button"
          className="gg-step"
          aria-label="Decrease Bet"
          disabled={p.busy}
          onClick={p.onDecreaseBet}
        >
          <Minus size={20} />
        </button>
        <button
          type="button"
          className="gg-bet__value"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
        </button>
        <button
          type="button"
          className="gg-step"
          aria-label="Increase Bet"
          disabled={p.busy}
          onClick={p.onIncreaseBet}
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="gg-runes">
        <button
          type="button"
          className="gg-rune gg-turbo"
          aria-label="Turbo Fast Mode"
          aria-pressed={p.turbo}
          data-turbo={p.turbo ? "on" : "off"}
          onClick={p.onTurbo}
        >
          <Zap size={16} />
          <span>Turbo</span>
        </button>
        <button
          type="button"
          className="gg-rune gg-auto"
          aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
          aria-pressed={p.autoSpin}
          onClick={p.onAuto}
        >
          {canStop ? <Square size={14} fill="currentColor" /> : <Repeat2 size={17} />}
          <span>{canStop ? "Stop" : "Auto"}</span>
        </button>
        <button
          type="button"
          className="gg-rune gg-bonus"
          aria-label="Buy Bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <Gem size={15} />
          <span>{p.inFree ? "Free" : "Bonus"}</span>
          <em>{p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}</em>
        </button>
        <button
          type="button"
          className="gg-rune gg-info"
          aria-label="Paytable Info"
          onClick={p.onInfo}
        >
          <Info size={18} />
          <span>Info</span>
        </button>
      </div>

      <button
        type="button"
        className="gg-spin"
        aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
        disabled={p.spinDisabled}
        onClick={p.onSpin}
        data-state={state}
      >
        <img
          className="gg-spin__art"
          src="/images/controls/glacier-spin-v1.png"
          alt=""
          aria-hidden="true"
        />
        <span className="gg-spin__face">
          {p.autoSpin && !p.busy ? <Square size={24} fill="currentColor" /> : null}
          <span>{spinLabel}</span>
        </span>
      </button>
    </section>
  );
}
