import type { CSSProperties } from "react";
import { RealmsSlot } from "@/components/maxhigh/RealmsSlot";
import { findRealmsGame } from "@/lib/realms";
import type { GamePlayProps } from "../types";
import type { GameSkin } from "../themes/skin";
import { SkinnedGame } from "../layouts/SkinnedGame";
import { REALMS_PRESETS } from "./presets";
import "./realms-preset.css";

const FONTS = {
  serif: 'Georgia, "Times New Roman", serif',
  sans: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
  mono: 'Consolas, "Cascadia Mono", "Courier New", monospace',
  round: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  display: '"Palatino Linotype", Palatino, Georgia, serif',
  gothic: 'Bahnschrift, "Arial Narrow", "Segoe UI", sans-serif',
  humanist: '"Century Gothic", "Avenir Next", "Segoe UI", sans-serif',
} as const;

/** Relative luminance 0..1 of a #rrggbb colour (dark ink goes on bright accents, white on dark ones). */
function luminance(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0.5;
  const n = parseInt(m[1]!, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

/**
 * Realms game with a dedicated layout preset. Keeps the game's own skin (atmosphere, artwork, sounds) and engine untouched;
 * adds the identity header and the preset hooks the shared stylesheet reads.
 */
export function PresetGame({
  gameId,
  skin,
  props,
}: {
  gameId: string;
  skin: GameSkin;
  props: GamePlayProps;
}) {
  const preset = REALMS_PRESETS[gameId]!;
  const def = findRealmsGame(gameId);
  const [accent, deep, soft, bg] = def?.palette ?? ["#facc15", "#854d0e", "#fef08a", "#120b02"];
  const cols = def?.board.cols ?? 6;
  const rows = def?.board.rows ?? 5;
  const words = (def?.name ?? gameId).split(" ");
  const last = words.pop() ?? "";
  const style = {
    "--rp-accent": accent,
    "--rp-deep": deep,
    "--rp-soft": soft,
    "--rp-bg": bg,
    "--rp-ink": luminance(accent) > 0.32 ? bg : "#ffffff",
    "--rp-font": FONTS[preset.font],
    // Board aspect (width / height): never wider than 1.4 so 8x4 boards get taller tiles instead of a thin strip.
    "--rp-ar": Math.min(cols / rows, 1.4).toFixed(4),
  } as CSSProperties;
  return (
    <SkinnedGame gameId={gameId} skin={skin}>
      <div
        className="rp-root"
        data-v={preset.variant}
        data-btn={preset.btn}
        data-spin={preset.spin}
        data-tile={preset.tile}
        data-tex={preset.tex}
        style={style}
      >
        <header className="rp-identity">
          <span className="rp-identity__brand">{preset.tagline}</span>
          <h1>
            {words.join(" ")} <span>{last}</span>
          </h1>
        </header>
        <RealmsSlot {...props} gameId={props.gameId ?? gameId} />
      </div>
    </SkinnedGame>
  );
}
