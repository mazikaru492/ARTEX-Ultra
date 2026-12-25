import { afterEach, describe, expect, it, vi } from "vitest";

import { LOCALE_STORAGE_KEY } from "./config";
import { getDateLocale } from "./datetime";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("date locale", () => {
  it("uses Japanese on a fresh browser and honors saved language choices", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCALE", "");
    expect(getDateLocale()).toBe("ja-JP");
    localStorage.setItem(LOCALE_STORAGE_KEY, "en");
    expect(getDateLocale()).toBe("en-US");
    localStorage.setItem(LOCALE_STORAGE_KEY, "invalid");
    expect(getDateLocale()).toBe("ja-JP");
  });

  it("uses the build locale during server rendering too", () => {
    vi.stubGlobal("window", undefined);
    vi.stubEnv("NEXT_PUBLIC_LOCALE", "es");
    expect(getDateLocale()).toBe("es-ES");
    vi.stubEnv("NEXT_PUBLIC_LOCALE", "ja");
    expect(getDateLocale()).toBe("ja-JP");
  });
});
