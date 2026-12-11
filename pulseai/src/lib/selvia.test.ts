import { describe, expect, it } from "vitest";
import { cx } from "./selvia";

describe("Selvia composition helpers", () => {
  it("composes class names without empty tokens", () => {
    expect(cx("panel", false, "active", null, undefined, "mono")).toBe("panel active mono");
  });
});
