import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImportedSong } from "./songStore";

const getUser = vi.fn();
const upload = vi.fn();
const remove = vi.fn();
const insert = vi.fn();
const single = vi.fn();
let configured = true;

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: () => configured,
  createClient: () => ({
    auth: { getUser },
    storage: { from: () => ({ upload, remove }) },
    from: () => ({
      insert,
      select: () => ({ eq: () => ({ single }) }),
    }),
  }),
}));

import { uploadSongToAccount } from "./supabaseSongStore";

const song: ImportedSong = {
  id: "song-1",
  title: "Song",
  artist: "Artist",
  durationSec: 10,
  bpm: 120,
  difficulty: "beginner",
  hasAudio: true,
  hasTab: true,
  createdAt: 1,
  tabFileName: "a.gp",
  audioFileNames: ["a.mp3"],
};
const request = () =>
  uploadSongToAccount({
    song,
    tabFile: new File(["tab"], "a.gp"),
    audioFile: new File(["audio"], "a.mp3"),
  });
const PATHS = ["u/song-1/a.gp", "u/song-1/a.mp3"];

describe("uploadSongToAccount", () => {
  beforeEach(() => {
    configured = true;
    vi.stubGlobal("window", { dispatchEvent: () => true });
    getUser.mockResolvedValue({ data: { user: { id: "u" } }, error: null });
    upload.mockResolvedValue({ error: null });
    remove.mockResolvedValue({ error: null });
    insert.mockResolvedValue({ error: null });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("returns the song marked as saved", async () => {
    expect(await request()).toMatchObject({ id: "song-1", persisted: true });
    expect(remove).not.toHaveBeenCalled();
  });

  it("refuses when signed out, in words a user can act on", async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: Object.assign(new Error("Auth session missing!"), {
        name: "AuthSessionMissingError",
      }),
    });
    await expect(request()).rejects.toThrow("Sign in to import songs.");
    expect(upload).not.toHaveBeenCalled();
  });

  it("returns null only when the build has no accounts", async () => {
    configured = false;
    expect(await request()).toBeNull();
  });

  it("cleans up when one of the two files fails", async () => {
    const error = new Error("too big");
    upload.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error });
    await expect(request()).rejects.toBe(error);
    expect(remove).toHaveBeenCalledWith(PATHS);
    expect(insert).not.toHaveBeenCalled();
  });

  it("cleans up when the row is rejected", async () => {
    const error = { code: "42501", message: "denied" };
    insert.mockResolvedValue({ error });
    single.mockResolvedValue({ data: null, error: { code: "PGRST116" } });
    await expect(request()).rejects.toBe(error);
    expect(remove).toHaveBeenCalledWith(PATHS);
  });

  it("succeeds when the row was saved but the response was lost", async () => {
    insert.mockResolvedValue({ error: { message: "Failed to fetch" } });
    single.mockResolvedValue({ data: { id: "song-1" }, error: null });
    expect(await request()).toMatchObject({ persisted: true });
    expect(remove).not.toHaveBeenCalled();
  });

  it("keeps the files when it cannot tell whether the row was saved", async () => {
    insert.mockResolvedValue({ error: { message: "Failed to fetch" } });
    single.mockResolvedValue({ data: null, error: { message: "Failed to fetch" } });
    await expect(request()).rejects.toMatchObject({ message: "Failed to fetch" });
    expect(remove).not.toHaveBeenCalled();
  });
});
