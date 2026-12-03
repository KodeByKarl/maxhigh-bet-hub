import { Flame, Info, Minus, Plus, Repeat2, RotateCw, Square, Zap } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { SlotControlDeckProps } from "@/components/maxhigh/SlotControlDeck";

/** Presentation only: the Realms engine owns every action and disabled state. */
export function AtelierConsole(p: SlotControlDeckProps) {
  const stopping =
    p.autoSpin || (p.supportsSkip !== false && (p.busy || (p.inFree && !p.freeSpinsPaused)));
  const label = p.busy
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
  const detail = p.inFree
    ? `Free spins · ${progress}${p.freeSpinsPaused ? " · paused" : ""}`
    : p.autoSpin
      ? `Auto · ${p.autoRemaining === "infinity" ? "∞" : (p.autoRemaining ?? "")} left`
      : p.busy
        ? "Transmutation in progress"
        : "Choose your stake · spin to transmute";
  return (
    <section
      className="atelier-console"
      aria-label="Game controls"
      data-slot-deck={p.gameId}
      data-busy={p.busy}
    >
      <div className="atelier-ledger">
        <div>
          <span>Balance</span>
          <strong title={formatMoney(p.balance)}>{formatMoney(p.balance)}</strong>
        </div>
        <div data-winning={p.win > 0}>
          <span>{p.busy ? "Round win" : "Last win"}</span>
          <strong title={formatMoney(p.win)}>{formatMoney(p.win)}</strong>
        </div>
        <button
          className="atelier-info"
          type="button"
          aria-label="Paytable Info"
          onClick={p.onInfo}
        >
          <Info size={20} />
        </button>
      </div>
      <div className="atelier-actions">
        <div className="atelier-stake" role="group" aria-label="Bet amount">
          <button
            type="button"
            aria-label="Decrease Bet"
            disabled={p.busy}
            onClick={p.onDecreaseBet}
          >
            <Minus size={18} />
          </button>
          <button
            type="button"
            className="atelier-stake__value"
            aria-label="Select Bet Amount"
            disabled={p.busy || !p.onSelectBet}
            onClick={p.onSelectBet}
          >
            <span>Total bet</span>
            <strong>{formatMoney(p.bet)}</strong>
          </button>
          <button
            type="button"
            aria-label="Increase Bet"
            disabled={p.busy}
            onClick={p.onIncreaseBet}
          >
            <Plus size={18} />
          </button>
        </div>
        <button
          type="button"
          className="atelier-bonus"
          disabled={!p.buyFeature || p.buyFeature.disabled}
          onClick={p.buyFeature?.onClick}
        >
          <Flame size={21} />
          <span>
            {p.inFree ? "Free spins" : "Buy bonus"}
            <strong>
              {p.inFree ? progress : p.buyFeature ? formatMoney(p.buyFeature.price) : "—"}
            </strong>
          </span>
        </button>
        <button
          type="button"
          className="atelier-spin"
          aria-label={label === "Skip" ? "Skip spin animation" : label}
          disabled={p.spinDisabled}
          onClick={p.onSpin}
          data-active={p.busy || p.autoSpin}
        >
          {p.autoSpin && !p.busy ? (
            <Square size={28} fill="currentColor" />
          ) : (
            <RotateCw size={32} />
          )}
          <span>{label}</span>
        </button>
        <div className="atelier-modes">
          <button
            type="button"
            aria-label={stopping ? "Stop Game" : "Auto Spin Settings"}
            aria-pressed={p.autoSpin}
            onClick={p.onAuto}
          >
            {stopping ? <Square size={18} /> : <Repeat2 size={20} />}
            <span>{stopping ? "Stop" : "Auto spin"}</span>
          </button>
          <button
            type="button"
            aria-label="Turbo Fast Mode"
            aria-pressed={p.turbo}
            onClick={p.onTurbo}
          >
            <Zap size={19} />
            <span>Turbo</span>
          </button>
        </div>
      </div>
      <div className="atelier-status" role="status" aria-live="polite">
        {detail}
      </div>
    </section>
  );
}
