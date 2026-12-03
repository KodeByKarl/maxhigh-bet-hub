import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./canopy-layout.css";

/** Canopy Kingdom (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="canopy-kingdom" skin={skin}>
      <header className="can-identity">
        <span className="can-identity__brand">HIGH ABOVE THE FOREST FLOOR</span>
        <h1>
          Canopy <span>Kingdom</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "canopy-kingdom"} />
    </SkinnedGame>
  );
}
