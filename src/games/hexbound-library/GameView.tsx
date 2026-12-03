import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./hex-layout.css";

/** Hexbound Library (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="hexbound-library" skin={skin}>
      <header className="hx-identity">
        <span className="hx-identity__brand">THE FORBIDDEN STACKS</span>
        <h1>
          Hexbound <span>Library</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "hexbound-library"} />
    </SkinnedGame>
  );
}
