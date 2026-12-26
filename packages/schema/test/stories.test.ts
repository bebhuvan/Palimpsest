import { expect, it } from "vitest";
import { ShortHistorySchema } from "../src/index.ts";

it("lists each linked page once, or the story page cannot be drawn", () => {
  const { entities } = ShortHistorySchema.shape.rabbitHoles.parse({
    entities: ["iyoba-idia", "benin-bronzes", "iyoba-idia", "benin-bronzes"],
  });
  expect(entities).toEqual(["iyoba-idia", "benin-bronzes"]);
});
