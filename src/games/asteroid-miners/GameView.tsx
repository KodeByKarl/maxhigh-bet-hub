import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./asteroid-layout.css";

/** Asteroid Miners (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="asteroid-miners" skin={skin}>
      <header className="am-identity">
        <span className="am-identity__brand">MAXHIGH / DEEP BELT</span>
        <h1>
          Asteroid <span>Miners</span>
        </h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "asteroid-miners"} />
    </SkinnedGame>
  );
}
