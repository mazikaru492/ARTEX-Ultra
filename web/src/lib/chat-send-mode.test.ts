import type { KeyboardEvent } from "react";

import { describe, expect, it } from "vitest";

import { shouldSubmitOnKey } from "./chat-send-mode";

function enter(isComposing = false, keyCode = 13, shiftKey = false, ctrlKey = false): KeyboardEvent {
  return { key: "Enter", shiftKey, ctrlKey, metaKey: false, nativeEvent: { isComposing, keyCode } } as KeyboardEvent;
}

describe("Japanese IME submission", () => {
  it("keeps composition confirmation out of both submission modes", () => {
    for (const mode of ["enter", "ctrl-enter"] as const) {
      expect(shouldSubmitOnKey(enter(true, 13, false, true), mode)).toBe(false);
      // Safari and some IMEs report 229 even when isComposing is already false.
      expect(shouldSubmitOnKey(enter(false, 229, false, true), mode)).toBe(false);
    }
  });

  it("still submits after composition and preserves newline shortcuts", () => {
    expect(shouldSubmitOnKey(enter(), "enter")).toBe(true);
    expect(shouldSubmitOnKey(enter(false, 13, true), "enter")).toBe(false);
    expect(shouldSubmitOnKey(enter(), "ctrl-enter")).toBe(false);
    expect(shouldSubmitOnKey(enter(false, 13, false, true), "ctrl-enter")).toBe(true);
  });
});
