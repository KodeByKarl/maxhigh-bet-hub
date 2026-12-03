import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./celtic-layout.css";

/** Celtic Clover Court (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="celtic-clover-court" skin={skin}>
      <header className="cel-identity">
        <span className="cel-identity__brand">THE FAE HOLD COURT</span>
        <h1>Celtic Clover Court</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "celtic-clover-court"} />
    </SkinnedGame>
  );
}
