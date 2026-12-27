import { expect, test } from "vitest";
import { foldCrumbs, isFolded } from "@/features/console/fold-crumbs";

/** What stays in sight of a trail of 100 px crumbs, with a 20 px "…". */
const shown = (count: number, space: number) => {
  const folded = foldCrumbs(Array<number>(count).fill(100), space, 20);
  return Array.from({ length: count }, (_, i) => i).filter((i) => !isFolded(i, folded, count));
};

test("the middle folds first, one at a time, and the root last", () => {
  expect(shown(5, 500)).toEqual([0, 1, 2, 3, 4]);
  expect(shown(5, 499)).toEqual([0, 2, 3, 4]);
  expect(shown(5, 419)).toEqual([0, 3, 4]);
  expect(shown(5, 319)).toEqual([3, 4]);
});

test("the parent and the current page never fold, however little room there is", () => {
  expect(shown(5, 0)).toEqual([3, 4]);
  expect(shown(3, 0)).toEqual([1, 2]);
  expect(shown(2, 0)).toEqual([0, 1]);
  expect(shown(1, 0)).toEqual([0]);
});
