import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./ashfall-layout.css";

/** Ashfall Citadel (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="ashfall-citadel" skin={skin}>
      <header className="ashfall-identity">
        <span className="ashfall-identity__brand">
          MAXHIGH <span>/</span> VOLCANIC REALMS
        </span>
        <h1>
          Ashfall <span>Citadel</span>
        </h1>
        <span className="ashfall-identity__detail">
          7 × 6 <i /> CLUSTER PAYS
        </span>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "ashfall-citadel"} />
    </SkinnedGame>
  );
}
