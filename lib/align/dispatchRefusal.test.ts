import { describe, expect, it } from "vitest";
import { dispatchRefusal } from "./dispatchRefusal";

describe("dispatchRefusal", () => {
  it("names the expired token and the fix", () => {
    const text = dispatchRefusal(401, '{"message":"Bad credentials"}');
    expect(text).toMatch(/expired or been revoked/);
    expect(text).toMatch(/ALIGN_GITHUB_TOKEN/);
    expect(text).not.toMatch(/Bad credentials/);
  });

  it("tells a rate limit apart from a missing permission", () => {
    expect(dispatchRefusal(403, "API rate limit exceeded")).toMatch(/rate limit/);
    expect(dispatchRefusal(403, "Resource not accessible")).toMatch(/Contents/);
  });
});
