import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./longship-layout.css";

/** Longship Raiders (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="longship-raiders" skin={skin}>
      <header className="ls-identity">
        <span className="ls-identity__brand">SAIL AT FIRST LIGHT</span>
        <h1>
          <svg viewBox="0 0 40 24" aria-hidden="true">
            <path d="M2 10c6 0 8-4 10-7 1 4 3 6 6 6h12c4 0 6-2 8-4-1 8-6 14-14 14H14C8 19 4 15 2 10Z" />
            <path d="M20 9V3l7 6Z" />
          </svg>
          Longship <span>Raiders</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "longship-raiders"} />
    </SkinnedGame>
  );
}
