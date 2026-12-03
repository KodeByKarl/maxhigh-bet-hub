import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./glyph-layout.css";

/** Glacier Glyphs (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="glacier-glyphs" skin={skin}>
      <header className="gg-identity">
        <span className="gg-identity__brand">RUNES OF THE FROZEN WALL</span>
        <h1>
          Glacier <span>Glyphs</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "glacier-glyphs"} />
    </SkinnedGame>
  );
}
