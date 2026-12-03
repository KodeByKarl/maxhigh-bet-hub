import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./gearspring-layout.css";

/** Gearspring Gala (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="gearspring-gala" skin={skin}>
      <header className="gs-identity">
        <span className="gs-identity__brand">THE WIND-UP CARNIVAL</span>
        <h1>Gearspring Gala</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "gearspring-gala"} />
    </SkinnedGame>
  );
}
