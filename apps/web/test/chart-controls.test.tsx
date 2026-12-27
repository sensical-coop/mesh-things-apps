import { RollingNumber } from "@mtt/ui/components/rolling-number";
import { EChartsAreaChart } from "@mtt/ui/vendor/evilcharts/charts/echarts-area-chart";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

// What each slot shows while it rolls: the glyph coming in, then the one leaving.
const slots = (container: HTMLElement) =>
  [...(container.querySelector("[aria-hidden]")?.children ?? [])].map((slot) =>
    slot.textContent.replace("\u200B", "·"),
  );

it("rolls only the digits that change, lined up on the decimal point", () => {
  const { container, rerender } = render(<RollingNumber text="99.5 °C" />);
  expect(container.textContent).toBe("99.5 °C");
  expect(container.querySelector("[aria-hidden]")).toBeNull();
  rerender(<RollingNumber text="101.5 °C" />);
  expect(slots(container)).toEqual(["1", "09", "19", ".", "5", " °C"]);
  // Assistive technology reads the figure once, as it stands.
  expect(screen.getByText("101.5 °C").closest("[aria-hidden]")).toBeNull();
});

it.each([
  ["another unit", "980 B", "1.2 KB"],
  ["no number", "12", "—"],
  ["two numbers", "10:30", "10:45"],
])("swaps at once with %s", (_, before, after) => {
  const { container, rerender } = render(<RollingNumber text={before} />);
  rerender(<RollingNumber text={after} />);
  expect(container.textContent).toBe(after);
  expect(container.querySelector("[aria-hidden]")).toBeNull();
});

function Stack({ names }: { names: Array<string> }) {
  const keys = names.map((_, index) => `s${index}`);
  const config = Object.fromEntries(keys.map((key, i) => [key, { label: names[i], colors: { light: ["red"] } }]));
  const row = Object.fromEntries(keys.map((key) => [key, 1]));
  return (
    <EChartsAreaChart
      data={[
        { time: "2026-06-01T10:00:00Z", ...row },
        { time: "2026-06-01T11:00:00Z", ...row },
      ]}
      config={config}
      xDataKey="time"
      renderer="svg"
      stackType="stacked"
      label="Receptions"
      timeAxis
      animation={false}
    >
      <EChartsAreaChart.Legend hideable />
      {keys.map((key) => (
        <EChartsAreaChart.Area key={key} dataKey={key} />
      ))}
    </EChartsAreaChart>
  );
}

const pressed = () =>
  Object.fromEntries(
    screen.getAllByRole("button").map((entry) => [entry.textContent, entry.getAttribute("aria-pressed") === "true"]),
  );

it("hides series from the legend, all but the last, and by name across ranges", () => {
  const { rerender } = render(<Stack names={["Position", "Text", "Telemetry"]} />);
  const press = (name: string, init = {}) => fireEvent.click(screen.getByRole("button", { name }), init);

  press("Position");
  expect(pressed()).toEqual({ Position: false, Text: true, Telemetry: true });
  expect(screen.getByRole("slider", { name: "Receptions" }).getAttribute("aria-valuetext")).toBe(
    "2026-06-01T11:00:00Z, Text 1, Telemetry 1",
  );

  // Another range ranks the types differently, so the same key now draws another one.
  rerender(<Stack names={["Text", "Position"]} />);
  expect(pressed()).toEqual({ Text: true, Position: false });
  press("Text");
  expect(pressed()).toEqual({ Text: true, Position: false });

  press("Position", { altKey: true });
  expect(pressed()).toEqual({ Text: false, Position: true });
});
