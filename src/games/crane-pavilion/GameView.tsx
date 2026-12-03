import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./crane-layout.css";

/** Crane Pavilion (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="crane-pavilion" skin={skin}>
      <header className="cra-identity">
        <span className="cra-identity__brand">BESIDE THE LAKE</span>
        <h1>Crane Pavilion</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "crane-pavilion"} />
    </SkinnedGame>
  );
}
