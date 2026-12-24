import type { MokuExpression } from '$lib/chat/expressions';

/** Body clips, and the hand poses of the Tegak A model (each brings its own face for its length). */
export type MokuPose = 'Wave' | 'Curious' | 'ThumbsUp' | 'Think' | 'Love' | 'PointViewer' | 'Cute';
export type MokuClip = MokuPose | 'Nod' | 'Blink' | 'Talk' | 'FingerHeart';
/** A mouth for lip-sync; null gives the face back its expression's own mouth. */
export type MokuMouth = 'talk_a' | 'talk_i' | 'talk_u' | 'talk_e' | 'talk_o' | 'closed' | null;
/** [x0, y0, x1, y1] in illustration px (the model's 1800×1338 canvas), or a preset of the model. */
export type MokuFrame = [number, number, number, number];

export declare const EXPRESSIONS: Record<MokuExpression, { eyes: string; brows: string; mouth: string; blush: string | null }>;

export declare class Moku {
  /** Where the head looks, -1..1 on each axis. */
  target: { set(x: number, y: number): void };
  /** The frame in use, after the renderer resolved presets. */
  frame: MokuFrame;
  setExpression(name: MokuExpression): void;
  setOutfit(name: 'jas' | 'liputan'): void;
  setMouth(shape: MokuMouth): void;
  play(name: MokuClip): void;
  /** True while a hand pose is on screen. */
  posing(): boolean;
  /** Flaps the mouth for `seconds`. */
  talk(seconds: number): void;
  resize(): void;
  update(dt: number): void;
  dispose(): void;
}

export declare function loadMoku(canvas: HTMLCanvasElement, url: string, frame: MokuFrame | 'bust' | 'face' | 'widget'): Promise<Moku>;
