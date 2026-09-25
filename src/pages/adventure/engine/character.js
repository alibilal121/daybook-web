// engine/character.js — thin wrapper.
// The game has exactly one character system: the broomrider.
// Every call to drawCharacter routes to drawBroomrider.
// If another style is ever added, this is where it would branch —
// for now, we don't check base.style === 'broomrider' at all: we just draw.

import { drawBroomrider } from './broomrider.js';
export { BROOMRIDER_VARIANTS } from './broomrider.js';

export function drawCharacter(
  ctx, x, y, t, phase, speed01, trail,
  base = {}, hair = null, top = null, bottom = null, accessory = undefined
) {
  drawBroomrider(ctx, x, y, t, phase, speed01, trail, base, hair, top, bottom, accessory);
}
