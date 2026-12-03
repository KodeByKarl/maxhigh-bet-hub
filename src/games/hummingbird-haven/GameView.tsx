import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./hb-layout.css";

/** Hummingbird Haven (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="hummingbird-haven" skin={skin}>
      <header className="hb-identity">
        <span className="hb-identity__brand">WINGS OVER THE BLOOMS</span>
        <h1>
          Hummingbird <span>Haven</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "hummingbird-haven"} />
    </SkinnedGame>
  );
}
