import type { MokuExpression } from '$lib/chat/expressions';
import type { MokuPose } from './renderer';

/**
 * The hand pose that goes with a reply's face. Each pose brings its own face
 * for its length (Curious → berbinar, ThumbsUp → senang, PointViewer → bangga,
 * Think → berpikir, Cute → wink), so only faces that match get one; the rest
 * (tsundere, malu, kaget, kesal, sedih, netral, lega) keep their hands down.
 */
const FOR: Partial<Record<MokuExpression, MokuPose[]>> = {
  senang: ['ThumbsUp', 'Love'],
  berbinar: ['Curious'],
  bangga: ['PointViewer'],
  wink: ['Cute'],
  berpikir: ['Think'],
};

let last: MokuPose | null = null;

/** A pose for `expression`, now and then (not every reply), and not the same one twice running. */
export function poseFor(expression: MokuExpression, chance = 0.7): MokuPose | null {
  const options = (FOR[expression] ?? []).filter((pose) => pose !== last);
  if (!options.length || Math.random() > chance) return null;
  last = options[Math.floor(Math.random() * options.length)];
  return last;
}
