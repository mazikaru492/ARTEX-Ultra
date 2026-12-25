import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { IntlRuntimeProvider } from "@/i18n/intl-runtime-provider";

import { DateRangePicker } from "./date-range-picker";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
});

describe("Japanese date range picker", () => {
  it("renders Japanese dates, months and accessible navigation labels", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCALE", "ja");
    render(
      <IntlRuntimeProvider>
        <DateRangePicker value={{ from: new Date(2026, 11, 1), to: new Date(2026, 11, 25) }} />
      </IntlRuntimeProvider>,
    );
    const trigger = screen.getByRole("button", { name: "2026年12月1日 - 2026年12月25日" });
    fireEvent.click(trigger);
    expect(screen.getByRole("button", { name: "次の月へ" })).toBeDefined();
    expect(screen.getByText("2026年12月")).toBeDefined();
  });
});
