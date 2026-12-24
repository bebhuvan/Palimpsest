import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { drawable, fitDek, loadOgFonts, renderOgCard } from "../src/compile/og-images.ts";

describe("OG cards", () => {
  it("drops glosses in scripts the card fonts cannot draw, keeping Latin accents", () => {
    expect(drawable("Khao Sam Kaeo (เขาสามแก้ว) was a port (c. 400 BCE).")).toBe(
      "Khao Sam Kaeo was a port (c. 400 BCE).",
    );
    expect(drawable("Chagatai (چغتای, Čaġatāy), also known as Turki")).toBe(
      "Chagatai, also known as Turki",
    );
    expect(drawable("Kumārajīva of Aśmaka")).toBe("Kumārajīva of Aśmaka");
    expect(fitDek("One. ".repeat(60)).length).toBeLessThanOrEqual(165);
  });

  it("renders a 1200×630 PNG from bundled fonts with no network", async () => {
    const card = {
      path: "t",
      kicker: "Realm",
      temper: "trade" as const,
      title: "Mali Empire",
      dek: "Gold and salt.",
      coords: [-8, 12] as [number, number],
    };
    const png = await renderOgCard(card, loadOgFonts(), [
      [
        [-10, 10],
        [0, 10],
        [0, 20],
        [-10, 20],
      ],
    ]);
    expect(await sharp(png).metadata()).toMatchObject({ format: "png", width: 1200, height: 630 });
  });
});
