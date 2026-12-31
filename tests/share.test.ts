import { expect, it, vi } from "vitest";
import { GET } from "@/app/share/[...card]/route";

const encode = vi.hoisted(() => vi.fn(async () => new ArrayBuffer(8)));
vi.mock("next/og", () => ({
  ImageResponse: class {
    arrayBuffer = encode;
  },
}));

const request = (login: string) =>
  GET(new Request("https://stackdux.dev"), {
    params: Promise.resolve({ card: ["universe", login] }),
  });

it("shares one encode per active card and falls back during a burst", async () => {
  encode.mockClear();
  const responses = await Promise.all(
    ["a", "b", "c", "d", "a", "e"].map(request),
  );
  expect(responses.map((r) => r.status)).toEqual([
    200, 200, 200, 200, 200, 307,
  ]);
  expect(responses[5].headers.get("location")).toBe("/og.png");
  expect(encode).toHaveBeenCalledTimes(4);
  expect((await request("e")).status).toBe(200);
});

it("does not cache failed renders or leave them in flight", async () => {
  encode.mockRejectedValueOnce(new Error("render failed"));
  const failed = await request("alice");
  expect(failed.status).toBe(307);
  expect(failed.headers.get("cache-control")).toBe("no-store");
  expect((await request("alice")).status).toBe(200);
});
