import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { ReactElement } from "react";
import { IntlProvider } from "react-intl";
import { afterEach, expect, test, vi } from "vitest";
import { RelativeTime } from "@/components/relative-time";
import { toRelative } from "@/lib/format";
import { chartRangeQuery, countDays, defaultChartRange } from "@/pages/devices/detail/chart-range";
import type { DeviceChartRange } from "@/pages/devices/detail/chart-range";
import { DeviceChartRangePicker } from "@/pages/devices/detail/chart-range-picker";

afterEach(() => vi.useRealTimers());

const local = (...parts: [number, number, number, number?, number?]) => new Date(...parts).toISOString();

test("a relative label counts hours within a day and calendar days past it", () => {
  vi.useFakeTimers({ now: new Date(2026, 5, 10, 10, 0) });
  expect(toRelative(local(2026, 5, 10, 10, 0), "en")).toBe("now");
  expect(toRelative(local(2026, 5, 9, 11, 0), "en")).toBe("23 hours ago");
  expect(toRelative(local(2026, 5, 9, 9, 0), "en")).toBe("yesterday");
  // 35 hours, but two dates back.
  expect(toRelative(local(2026, 5, 8, 23, 0), "en")).toBe("2 days ago");
  expect(toRelative(local(2026, 4, 10), "en")).toBe("last month");
  expect(toRelative("not a date", "en")).toBeNull();
});

test("a relative label moves on while the page stays open, and catches up when the tab is shown again", () => {
  vi.useFakeTimers({ now: new Date(2026, 5, 10, 10, 0) });
  render(
    <IntlProvider locale="en" onError={() => {}}>
      <RelativeTime iso={local(2026, 5, 10, 9, 58)} />
    </IntlProvider>,
  );
  const label = screen.getByText("2 minutes ago");
  act(() => void vi.advanceTimersByTime(60_000));
  expect(label.textContent).toBe("3 minutes ago");

  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(vi.getTimerCount()).toBe(0);
  act(() => void vi.advanceTimersByTime(3_600_000));
  hidden.mockReturnValue(false);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(label.textContent).toBe("1 hour ago");
  hidden.mockRestore();
});

test("a day the clocks change still counts as one", () => {
  // Every date of a year, so the change is in there whatever zone runs the test.
  for (let day = 1; day <= 365; day += 1) {
    expect(countDays(new Date(2026, 0, day), new Date(2026, 0, day + 1))).toBe(2);
  }
});

function Picker({ onChange }: { onChange: (range: DeviceChartRange) => void }): ReactElement {
  const [range, setRange] = useState(defaultChartRange);
  return (
    <IntlProvider locale="en" onError={() => {}}>
      <DeviceChartRangePicker
        value={range}
        onChange={(next) => {
          setRange(next);
          onChange(next);
        }}
      />
    </IntlProvider>
  );
}

test("the second day is previewed before it is picked, and a pick on a finished range starts over", async () => {
  vi.useFakeTimers({ now: new Date(2026, 5, 20, 12, 0), toFake: ["Date"] });
  const user = userEvent.setup();
  const onChange = vi.fn<(range: DeviceChartRange) => void>();
  render(<Picker onChange={onChange} />);
  const day = (name: RegExp) => screen.findByRole("button", { name });

  await user.click(screen.getByRole("button", { name: "Last 24 hours" }));
  await user.click(await day(/May 28th, 2026/));
  await user.hover(await day(/June 3rd, 2026/));
  expect(screen.getByText(/^May 28 – Jun 3, 2026$/)).toBeTruthy();
  expect(screen.getByText(/^7 days · /)).toBeTruthy();
  // Tomorrow can't end a range, so the preview stays where it was.
  await user.hover(await day(/June 21st, 2026/));
  expect(screen.getByText(/^May 28 – Jun 3, 2026$/)).toBeTruthy();

  await user.click(await day(/June 3rd, 2026/));
  await user.click(await day(/June 10th, 2026/));
  await user.click(await day(/June 8th, 2026/));
  await user.click(screen.getByRole("button", { name: "Apply dates" }));
  expect(chartRangeQuery(onChange.mock.calls[0]![0])).toEqual({ start: local(2026, 5, 8), stop: local(2026, 5, 11) });
});

test("the arrow keys carry the focus, so Enter picks the day they reached", async () => {
  vi.useFakeTimers({ now: new Date(2026, 5, 20, 12, 0), toFake: ["Date"] });
  const user = userEvent.setup();
  const onChange = vi.fn<(range: DeviceChartRange) => void>();
  render(<Picker onChange={onChange} />);

  await user.click(screen.getByRole("button", { name: "Last 24 hours" }));
  await user.click(await screen.findByRole("button", { name: /June 8th, 2026/ }));
  await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
  await user.click(screen.getByRole("button", { name: "Apply dates" }));
  expect(chartRangeQuery(onChange.mock.calls[0]![0])).toEqual({ start: local(2026, 5, 8), stop: local(2026, 5, 11) });
});
