/** Structural layouts of the preset console. Each is a distinct arrangement of the same controls (see realms-preset.css). */
export type PresetVariant =
  | "trio" // Bonus · Spin · Auto in one row, bet bar under it
  | "dock" // big Spin on one side, Bonus over Auto on the other, bet bar under
  | "ziggurat" // arched Spin between Balance and Win, stepped rows below
  | "gauge" // round Bet gauge, Spin plate, Bonus / Auto + Settings stack
  | "chips" // four chips on top, full-width Spin bar at the bottom (thumb zone)
  | "belt" // Bet · Spin · Bonus as one joined pill, Auto + Settings under it
  | "tabbar" // tab bar with a raised, notched Spin
  | "bench" // Spin lever, four keys, readout last
  | "dual" // Bonus and Spin as two primaries, three pills under them
  | "brick" // staggered rows: Bet · Bonus / Auto+Settings · Spin
  | "sun" // round Spin flanked by two stacked buttons on each side
  | "capsule"; // short dock with a tall capsule Spin at the thumb side

export type PresetFont = "serif" | "sans" | "mono" | "round" | "display" | "gothic" | "humanist";
export type PresetBtn = "pill" | "round" | "soft" | "square";
export type PresetSpin = "round" | "pill" | "soft" | "leaf" | "plate";
export type PresetTile = "round" | "plate" | "capsule" | "arch" | "slab" | "orb" | "ticket";
export type PresetTex = "none" | "scales" | "fibres" | "rivets" | "dots" | "lines" | "grid";

export type RealmsPreset = {
  variant: PresetVariant;
  font: PresetFont;
  btn: PresetBtn;
  spin: PresetSpin;
  tile: PresetTile;
  tex: PresetTex;
  /** lucide icon key used on the Spin button (see ICONS in PresetConsole). */
  icon: string;
  /** Small line above the title. */
  tagline: string;
};
