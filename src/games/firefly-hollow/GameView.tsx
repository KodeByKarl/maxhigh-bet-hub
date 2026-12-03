import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./firefly-layout.css";

/** Firefly Hollow (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="firefly-hollow" skin={skin}>
      <header className="fh-identity">
        <span className="fh-identity__brand">AT DUSK THE HOLLOW GLOWS</span>
        <h1>
          Firefly <span>Hollow</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "firefly-hollow"} />
    </SkinnedGame>
  );
}
