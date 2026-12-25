import { expect, it } from "vitest";
import { keepPlace, placeIn } from "./scroll";

it("keeps your place in a tab, and starts any other page at the top", () => {
  expect(placeIn("/record")).toBe(0);
  keepPlace("/record", 300);
  keepPlace("/record/journal", 500);
  expect(placeIn("/record/journal")).toBe(0);
  expect(placeIn("/record")).toBe(300);
});
