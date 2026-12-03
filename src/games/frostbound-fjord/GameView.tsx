import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./frost-layout.css";

/** Frostbound Fjord (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="frostbound-fjord" skin={skin}>
      <header className="ff-identity">
        <span className="ff-identity__brand">RAIDERS OF THE ICE</span>
        <h1>
          Frostbound <span>Fjord</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "frostbound-fjord"} />
    </SkinnedGame>
  );
}
