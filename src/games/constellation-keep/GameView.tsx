import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./constellation-layout.css";

/** Constellation Keep (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="constellation-keep" skin={skin}>
      <header className="con-identity">
        <span className="con-identity__brand">WHERE THE STARS STAND GUARD</span>
        <h1>
          Constellation <span>Keep</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "constellation-keep"} />
    </SkinnedGame>
  );
}
