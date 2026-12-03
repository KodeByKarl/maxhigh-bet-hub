import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import type { GamePlayProps } from "../shared/types";
import { SkinnedGame } from "../shared/layouts/SkinnedGame";
import { skin } from "./game.theme";
import "./clockwork-layout.css";

/** Clockwork Cache (Realms engine, own presentation). */
export function GameView(props: GamePlayProps) {
  return (
    <SkinnedGame gameId="clockwork-cache" skin={skin}>
      <header className="cw-identity">
        <span className="cw-identity__brand">THE INVENTOR&apos;S VAULT</span>
        <h1>Clockwork Cache</h1>
      </header>
      <RealmsSlot {...props} gameId={props.gameId ?? "clockwork-cache"} />
    </SkinnedGame>
  );
}
