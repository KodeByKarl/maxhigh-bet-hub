import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./atelier-layout.css";

/** Alchemist Atelier (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="alchemist-atelier" skin={skin}>
      <header className="atelier-identity">
        <span className="atelier-identity__eyebrow">MAXHIGH · THE TRANSMUTATION ROOM</span>
        <h1>Alchemist Atelier</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "alchemist-atelier"} />
    </SkinnedGame>
  );
}
