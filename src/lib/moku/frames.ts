import type { MokuFrame } from './renderer';

/**
 * Where Moku-san is framed, in px of the model's 1800×1338 illustration, and
 * the still of each framing in static/moku/ (rendered from the model at that
 * frame; render it again if the frame or the model changes).
 *
 * The model is Tegak A (upright, facing front; face centred at x 900), the
 * same Moku as the editorial videos, with its hand poses.
 */

/** Head and shoulders, square (frame [520, 210, 1280, 970]): the small stills on /moku. */
export const AVATAR_POSTER = '/moku/moku-avatar.png?v=2';

/**
 * Head and shoulders, 3:4, for Moku-san rising over the rim of a circle: live
 * in the chat panel's header, and as the floating button's still (moku-fab.png).
 */
export const POPOUT_FRAME: MokuFrame = [450, 60, 1350, 1260];
export const POPOUT_POSTER = '/moku/moku-panel.webp?v=2';

/**
 * The whole bust, centred on her face, with room either side for the hand
 * poses (the arms come in from the bottom edge): the /moku stage.
 */
export const STAGE_FRAME: MokuFrame = [160, 70, 1640, 1338];
export const STAGE_POSTER = '/moku/moku-stage.webp?v=2';
