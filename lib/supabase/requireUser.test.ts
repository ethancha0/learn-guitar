import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const createClient = vi.fn(async () => ({ auth: { getUser } }));
vi.mock("./server", () => ({ createClient: () => createClient() }));

import { requireUser } from "./requireUser";

describe("requireUser", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "key");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("rejects a signed-out request", async () => {
    // What supabase-js returns with no session: an error *and* a null user.
    getUser.mockResolvedValue({
      data: { user: null },
      error: new Error("Auth session missing!"),
    });
    const denied = await requireUser();
    expect(denied?.status).toBe(401);
    expect(await denied?.json()).toEqual({ error: "Sign in to import songs." });
  });

  it("lets a signed-in request through", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u" } }, error: null });
    expect(await requireUser()).toBeNull();
  });

  it("stays open when the build has no accounts at all", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(await requireUser()).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });
});
