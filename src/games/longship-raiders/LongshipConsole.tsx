import { Anchor, Info, Minus, Plus, Repeat2, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Longship Raiders presentation only. Realms owns state, wager guards and every callback. */
export function LongshipConsole(p: SlotControlDeckProps) {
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
  const state = p.busy ? "busy" : p.autoSpin ? "auto" : p.inFree ? "free" : "idle";
  const progress = p.freeSpinsProgress
    ? `${p.freeSpinsProgress.current}/${p.freeSpinsProgress.total}`
    : `${p.freeSpins ?? 0} left`;

  return (
    <section
      className="ls-console"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
      aria-label="Game controls"
    >
      <div className="ls-ledger">
        <div className="ls-meter" data-meter="balance">
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div className="ls-meter" data-meter="win" data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
      </div>

      <div className="ls-bet">
        <button
          type="button"
          className="ls-step"
          aria-label="Decrease Bet"
          disabled={p.busy}
          onClick={p.onDecreaseBet}
        >
          <Minus size={20} />
        </button>
        <button
          type="button"
          className="ls-bet__value"
          aria-label="Select Bet Amount"
          disabled={p.busy || !p.onSelectBet}
          onClick={p.onSelectBet}
        >
          <span>Bet</span>
          <strong title={formatMoney(p.bet)}>{formatMoney(p.bet)}</strong>
        </button>
        <button
          type="button"
          className="ls-step"
          aria-label="Increase Bet"
          disabled={p.busy}
          onClick={p.onIncreaseBet}
        >
          <Plus size={20} />
        </button>
      </div>

      <div className="ls-side ls-side--l">
        <button
          type="button"
          className="ls-chip ls-turbo"
          aria-label="Turbo Fast Mode"
          aria-pressed={p.turbo}
          data-turbo={p.turbo ? "on" : "off"}
          onClick={p.onTurbo}
        >
          <Zap size={17} />
          <span>Turbo</span>
          <em>{p.turbo ? "On" : "Off"}</em>
        </button>
        <button
          type="button"
          className="ls-chip ls-auto"
          aria-label={canStop ? "Stop Game" : "Auto Spin Settings"}
          aria-pressed={p.autoSpin}
          onClick={p.onAuto}
        >
          {canStop ? <Square size={15} fill="currentColor" /> : <Repeat2 size={18} />}
          <span>{canStop ? "Stop" : "Auto"}</span>
        </button>
      </div>

      <button
        type="button"
        className="ls-spin"
        aria-label={spinLabel === "Skip" ? "Skip spin animation" : spinLabel}
        disabled={p.spinDisabled}
        onClick={p.onSpin}
        data-state={state}
      >
        <svg className="ls-spin__shield" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="57" className="ls-spin__rim" />
          {Array.from({ length: 16 }, (_, i) => (
            <circle
              key={i}
              className="ls-spin__stud"
              cx={60 + 51 * Math.cos((i * Math.PI) / 8)}
              cy={60 + 51 * Math.sin((i * Math.PI) / 8)}
              r="2.6"
            />
          ))}
          <circle cx="60" cy="60" r="44" className="ls-spin__planks" />
          <path className="ls-spin__seams" d="M60 16v88M16 60h88M29 29l62 62M29 91l62-62" />
          <circle cx="60" cy="60" r="31" className="ls-spin__boss" />
        </svg>
        <span className="ls-spin__face">
          {p.autoSpin && !p.busy ? (
            <Square size={20} fill="currentColor" />
          ) : (
            <svg className="ls-spin__rune" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2v20M12 6l6 5M12 6 6 11M12 12l6 5M12 12l-6 5" />
            </svg>
          )}
          <span>{spinLabel}</span>
        </span>
      </button>

      <div className="ls-side ls-side--r">
        <button
          type="button"
          className="ls-chip ls-bonus"
          aria-label="Buy Bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <Anchor size={17} />
          <span>{p.inFree ? "Free" : "Bonus"}</span>
          <em>{p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}</em>
        </button>
        <button
          type="button"
          className="ls-chip ls-info"
          aria-label="Paytable Info"
          onClick={p.onInfo}
        >
          <Info size={18} />
          <span>Info</span>
        </button>
      </div>
    </section>
  );
}
