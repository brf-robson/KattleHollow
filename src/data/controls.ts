/**
 * Every key and controller button, for the read-only Controls tab in
 * Settings (Phase 4.5). Labels for keys are the same in every language;
 * the action names are in the dictionaries (settings.keys).
 *
 * When a binding changes in the code (GameCanvas, App, useGamepad), change
 * it here too.
 */
export type ControlAction =
  | 'move'
  | 'jog'
  | 'look'
  | 'cameraTurn'
  | 'recenter'
  | 'zoom'
  | 'hop'
  | 'interact'
  | 'store'
  | 'journal'
  | 'album'
  | 'track'
  | 'hideHud'
  | 'photo'
  | 'pause'
  | 'mute';

export type MenuAction = 'menuMove' | 'menuTabs' | 'menuCategories' | 'menuBack' | 'repeatTea' | 'sellFive';

export const PLAY_CONTROLS: readonly { action: ControlAction; keys: string; pad: string }[] = [
  { action: 'move', keys: 'W A S D / ↑ ← ↓ →', pad: 'L' },
  { action: 'jog', keys: 'Shift', pad: 'L (100%)' },
  { action: 'look', keys: 'Mouse', pad: 'R' },
  { action: 'cameraTurn', keys: 'Q / R', pad: 'R' },
  { action: 'recenter', keys: 'V', pad: 'R3' },
  { action: 'zoom', keys: 'Wheel', pad: 'LT / RT' },
  { action: 'hop', keys: 'Space', pad: 'X' },
  { action: 'interact', keys: 'E / F', pad: 'A' },
  { action: 'store', keys: 'B', pad: 'LB' },
  { action: 'journal', keys: 'J', pad: 'RB / Back' },
  { action: 'album', keys: 'L', pad: 'D-pad ↑' },
  { action: 'track', keys: 'T', pad: 'D-pad ← →' },
  { action: 'hideHud', keys: 'H', pad: 'D-pad ↓' },
  { action: 'photo', keys: 'C', pad: 'Y' },
  { action: 'pause', keys: 'P / Esc', pad: 'Start' },
  { action: 'mute', keys: 'M', pad: '' },
];

export const MENU_CONTROLS: readonly { action: MenuAction; keys: string; pad: string }[] = [
  { action: 'menuMove', keys: 'Tab', pad: 'D-pad / L' },
  { action: 'menuTabs', keys: '', pad: 'LB / RB' },
  { action: 'menuCategories', keys: '', pad: 'LT / RT' },
  { action: 'menuBack', keys: 'Esc', pad: 'B' },
  { action: 'repeatTea', keys: 'R', pad: 'X' },
  { action: 'sellFive', keys: 'Shift + Enter', pad: 'Y' },
];
