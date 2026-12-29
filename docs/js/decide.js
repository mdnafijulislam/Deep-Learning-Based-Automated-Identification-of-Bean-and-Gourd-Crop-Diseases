// What the app says about a photo. The rule is the same for every class:
//   other     the photo does not look like hyacinth bean or bottle gourd (webapp_tools/scope_check.py)
//   mismatch  the user named a crop that the model hardly sees in the photo
//   unknown   no class is probable enough
//   ok        one class is recognised
// Only "ok" shows a class with its symptoms and advice.
import { CLASSES } from "./classes.js?v=289d780cdd3b";

/** Smallest probability at which a class is shown. Set by the rule of notebook 15 of the training code: on photos of other teams
    no more wrong names than with the model before (about 5 of 100 photos). */
export const LIMIT = 0.81;
/** Smallest share of the crop that the user named. */
export const CROP_SHARE = 0.3;

/** probs: the ten probabilities; scope: bean-or-gourd score, above 0 = yes; crop: "bean", "gourd" or "" when nobody named it. */
export function decide(probs, scope, crop = "") {
  const mine = probs.map((p, i) => (!crop || CLASSES[i].crop === crop ? p : 0)), share = mine.reduce((a, b) => a + b, 0);
  const best = mine.indexOf(Math.max(...mine)), sure = mine[best] / share;       // the named crop leaves only its own classes
  const state = scope <= 0 ? "other" : share < CROP_SHARE ? "mismatch" : sure < LIMIT ? "unknown" : "ok";
  return { state, best, sure, share };
}
