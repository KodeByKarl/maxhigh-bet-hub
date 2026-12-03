import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./koi-layout.css";

/** Cosmic Koi (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="cosmic-koi" skin={skin}>
      <header className="koi-identity">
        <span className="koi-identity__brand">A RIVER OF STARS</span>
        <h1>
          Cosmic <span>Koi</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "cosmic-koi"} />
    </SkinnedGame>
  );
}
