import { DataTable } from "@mtt/ui/components/data-table";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";

type Row = { id: string };
const rows = (count: number): Array<Row> => Array.from({ length: count }, (_, i) => ({ id: `row ${i + 1}` }));
const columns = [{ accessorKey: "id", header: "Name" }];

const table = (count: number, pageResetKey?: string) => (
  <DataTable data={rows(count)} columns={columns} getRowId={(row) => row.id} pageResetKey={pageResetKey} />
);
const range = () => screen.getByText(/of \d+$/).textContent;

test("refreshed rows keep the page; a new filter or a sort goes back to the first", async () => {
  const user = userEvent.setup();
  const { rerender } = render(table(80, "a"));
  await user.click(screen.getByRole("button", { name: "3" }));
  expect(range()).toBe("51 – 75 of 80");

  rerender(table(81, "a"));
  await expect.poll(range).toBe("51 – 75 of 81");

  rerender(table(81, "b"));
  await expect.poll(range).toBe("1 – 25 of 81");

  await user.click(screen.getByRole("button", { name: "Next page" }));
  expect(range()).toBe("26 – 50 of 81");
  await user.click(screen.getByRole("columnheader", { name: "Name" }));
  await expect.poll(range).toBe("1 – 25 of 81");
});

test("a refresh that shortens the list falls back to its last page", async () => {
  const user = userEvent.setup();
  const { rerender } = render(table(80, "a"));
  await user.click(screen.getByRole("button", { name: "4" }));
  rerender(table(30, "a"));
  expect(range()).toBe("26 – 30 of 30");
});

test("a table that doesn't refresh itself starts over on new rows", async () => {
  const user = userEvent.setup();
  const { rerender } = render(table(80));
  await user.click(screen.getByRole("button", { name: "3" }));
  rerender(table(79));
  await expect.poll(range).toBe("1 – 25 of 79");
});
