import { it, expect } from "vitest";
import {
  generate,
  createOrbitSampler,
  position,
} from "@/features/universe/engine";
import { flipRows } from "@/features/universe/capture";
import { data } from "./fixtures";

it("shares orbit coordinates only within the current canvas and planet", () => {
  const first = generate(data()).planets[0];
  const second = generate({
    ...data(),
    profile: { ...data().profile, id: 934 },
  }).planets[0];
  expect(second.id).toBe(first.id);
  const sample = createOrbitSampler();
  const buffer = sample(first, 0);
  expect(sample(first, 0)).toBe(buffer);
  expect(sample(second, 0)).not.toBe(buffer);
  expect(sample(second, 0)).toEqual(position(second, 0));
  expect(createOrbitSampler()(first, 0)).not.toBe(buffer);
  for (const time of [0, 2.42, 350, 0]) {
    expect(sample(first, time)).toBe(buffer);
    expect(buffer).toEqual(position(first, time));
  }
});

it.each([1, 2, 3, 8, 63])(
  "flips %i rows in place without changing the RGBA order",
  (height) => {
    const stride = 4 * 21;
    const bytes = Uint8Array.from(
      { length: stride * height },
      (_, i) => i % 251,
    );
    const original = bytes.slice();
    const row = new Uint8Array(stride);
    flipRows(bytes, row);
    for (let i = 0; i < height; i++) {
      const src = (height - i - 1) * stride;
      expect(bytes.subarray(i * stride, (i + 1) * stride)).toEqual(
        original.subarray(src, src + stride),
      );
    }
    flipRows(bytes, row);
    expect(bytes).toEqual(original);
  },
);
