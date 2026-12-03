import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./babylon-layout.css";

/** Babylon Gardens (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="babylon-gardens" skin={skin}>
      <header className="bab-identity">
        <span className="bab-identity__brand">THE TERRACES OF</span>
        <h1>Babylon Gardens</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "babylon-gardens"} />
    </SkinnedGame>
  );
}
