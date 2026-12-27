import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { expect, it } from "vitest";
import { useReadingsSeriesQueries } from "@/features/readings/queries";
import { createQueryClient } from "@/lib/query-client";
import { API, server } from "./server";

const CHANNEL = "environment.temperature";

it("keeps a channel's points while another range loads, and never lends them to another device", async () => {
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get(`${API}/readings/devices/:device`, async ({ request, params }) => {
      const start = new URL(request.url).searchParams.get("start");
      if (params.device !== "a" || start !== "-24h") {
        await gate;
      }
      return HttpResponse.json({
        mesh_id: "m",
        node_id: 1,
        payload_kind: "environment",
        series: [{ channel: CHANNEL, points: [{ time: "2026-06-01T10:00:00Z", value: start === "-24h" ? 1 : 7 }] }],
      });
    }),
  );
  const client = createQueryClient();
  const { result, rerender } = renderHook(
    ({ device, start, window }) =>
      useReadingsSeriesQueries(device, [{ channel: CHANNEL }], { start, window }, true)(CHANNEL),
    {
      initialProps: { device: "a", start: "-24h", window: "1h" },
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  await waitFor(() => expect(result.current.points?.[0]?.value).toBe(1));

  rerender({ device: "a", start: "-7d", window: "6h" });
  // Still the day's points, read with the day's bucket.
  expect(result.current).toMatchObject({
    isPending: false,
    isStale: true,
    windowMs: 3_600_000,
    points: [{ value: 1 }],
  });
  release();
  await waitFor(() => expect(result.current).toMatchObject({ isStale: false, windowMs: 21_600_000 }));
  expect(result.current.points?.[0]?.value).toBe(7);

  rerender({ device: "b", start: "-7d", window: "6h" });
  expect(result.current).toMatchObject({ isPending: true, isStale: false, points: undefined });
});
