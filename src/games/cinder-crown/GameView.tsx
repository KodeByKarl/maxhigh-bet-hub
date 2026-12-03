import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./cinder-layout.css";

/** Cinder Crown (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="cinder-crown" skin={skin}>
      <header className="cin-identity">
        <span className="cin-identity__brand">FORGED IN THE VOLCANO</span>
        <h1>
          Cinder <span>Crown</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "cinder-crown"} />
    </SkinnedGame>
  );
}
