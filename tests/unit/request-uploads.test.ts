// The browser side of attaching files: what is accepted, and sending with retry.
import { createClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { fitWithin, prepareFile } from "@/lib/uploads/prepare";
import { createSender, uploadFiles } from "@/lib/uploads/send";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/env", () => ({
  supabaseUrl: () => "http://storage.test",
  supabasePublishableKey: () => "key",
}));

const MB = 1024 * 1024;
const blob = (type: string, size = 10) => new Blob([new Uint8Array(size)], { type });

describe("preparing a file", () => {
  test("fits the longest side, without enlarging", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(10000, 1)).toEqual({ width: 1600, height: 1 });
  });

  test("a photo is replaced by the compressed one, whatever its size was", async () => {
    const small = blob("image/jpeg");
    const compress = async () => small;
    for (const type of ["image/png", "image/heic"]) {
      expect(await prepareFile(blob(type, 11 * MB), compress)).toEqual({ ok: true, blob: small });
    }
  });

  test("a photo the browser cannot decode is refused", async () => {
    const unreadable = { ok: false, problem: "unreadable" };
    const throws = async () => Promise.reject(new Error("decode"));
    expect(await prepareFile(blob("image/jpeg"), throws)).toEqual(unreadable);
    expect(await prepareFile(blob("image/jpeg"), async () => null)).toEqual(unreadable);
  });

  test("a video is sent as it is, up to the limit", async () => {
    const video = blob("video/quicktime");
    expect(await prepareFile(video)).toEqual({ ok: true, blob: video });
    expect(await prepareFile(blob("video/mp4", 50 * MB + 1))).toEqual({
      ok: false,
      problem: "too_large",
    });
    expect(await prepareFile(blob("video/mp4", 0))).toEqual({ ok: false, problem: "unreadable" });
  });

  test("other types are refused", async () => {
    for (const type of ["application/pdf", "video/avi", ""]) {
      expect(await prepareFile(blob(type))).toEqual({ ok: false, problem: "type" });
    }
  });
});

describe("sending", () => {
  const uploads = [
    { index: 0, path: "a", token: "ta" },
    { index: 2, path: "c", token: "tc" },
  ];
  const blobs = [blob("image/jpeg", 1), blob("image/jpeg", 2), blob("video/mp4", 3)];
  const uploadToSignedUrl = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createClient).mockReturnValue({
      storage: { from: () => ({ uploadToSignedUrl }) },
    } as never);
  });

  test("returns the failed uploads, with their tokens, after trying them all", async () => {
    const send = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const onSent = vi.fn();
    expect(await uploadFiles(uploads, blobs, send, onSent)).toEqual([uploads[0]]);
    expect(send.mock.calls).toEqual([
      [uploads[0], blobs[0]],
      [uploads[1], blobs[2]],
    ]);
    expect(onSent).toHaveBeenCalledTimes(1);
  });

  test("uploads to the signed address with the file's type", async () => {
    uploadToSignedUrl.mockResolvedValue({ error: null });
    await createSender()(uploads[1], blobs[2]);
    expect(uploadToSignedUrl).toHaveBeenCalledWith("c", "tc", blobs[2], {
      contentType: "video/mp4",
    });
  });

  test("a file that is already there counts as sent; other errors do not", async () => {
    uploadToSignedUrl.mockResolvedValueOnce({ error: { statusCode: "409" } });
    await expect(createSender()(uploads[0], blobs[0])).resolves.toBeUndefined();
    uploadToSignedUrl.mockResolvedValueOnce({ error: { statusCode: "403" } });
    await expect(createSender()(uploads[0], blobs[0])).rejects.toEqual({ statusCode: "403" });
  });
});
