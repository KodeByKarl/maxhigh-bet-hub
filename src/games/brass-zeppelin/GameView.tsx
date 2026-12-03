import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./brass-layout.css";

/** Brass Zeppelin (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="brass-zeppelin" skin={skin}>
      <header className="zep-identity">
        <span className="zep-identity__brand">JET STREAM EXPRESS</span>
        <h1>Brass Zeppelin</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "brass-zeppelin"} />
    </SkinnedGame>
  );
}
