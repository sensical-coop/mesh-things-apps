import { fireEvent, render as renderBare, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { IntlProvider } from "react-intl";
import { expect, test, vi } from "vitest";
import { DataTable } from "@/components/data-table";
import en from "@/locales/en.json";

const render = (ui: ReactElement) =>
  renderBare(ui, {
    wrapper: ({ children }) => (
      <IntlProvider locale="en" messages={en}>
        {children}
      </IntlProvider>
    ),
  });

type Row = { id: string };
const rows = (count: number): Array<Row> => Array.from({ length: count }, (_, i) => ({ id: `row ${i + 1}` }));
const columns = [{ accessorKey: "id", header: "Name" }];

const table = (count: number, pageResetKey?: string) => (
  <DataTable id="test" data={rows(count)} columns={columns} getRowId={(row) => row.id} pageResetKey={pageResetKey} />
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
  await user.click(screen.getByRole("button", { name: "Name" }));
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

type Reading = { id: string; value?: number | string | null };
const readings: Array<Reading> = [
  { id: "ten", value: 10 },
  { id: "null", value: null },
  { id: "two", value: 2 },
  { id: "missing" },
  { id: "thirty", value: 30 },
];
const readingColumns = [
  { accessorKey: "id", header: "Name" },
  { accessorKey: "value", header: "Value" },
  { id: "note", header: "Note", cell: () => null },
];
const names = () =>
  within(screen.getByRole("grid"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0]?.textContent);
const readingTable = (data = readings) => (
  <DataTable id="readings" data={data} columns={readingColumns} getRowId={(row) => row.id} />
);

test("sorts ascending, descending and back, with empty cells last both ways", async () => {
  const user = userEvent.setup();
  render(readingTable());
  const header = screen.getByRole("columnheader", { name: "Value" });
  const sort = within(header).getByRole("button");

  await user.click(sort);
  expect(names()).toEqual(["two", "ten", "thirty", "null", "missing"]);
  expect(header.getAttribute("aria-sort")).toBe("ascending");
  expect(screen.getByText("Sorted by Value, ascending")).toBeTruthy();

  await user.click(sort);
  expect(names()).toEqual(["thirty", "ten", "two", "null", "missing"]);
  expect(header.getAttribute("aria-sort")).toBe("descending");

  await user.click(sort);
  expect(names()).toEqual(["ten", "null", "two", "missing", "thirty"]);
  expect(header.hasAttribute("aria-sort")).toBe(false);
});

test("text sorts by the numbers in it, not letter by letter", async () => {
  const user = userEvent.setup();
  render(readingTable(["Node 10", "node 2", "Node 1"].map((id) => ({ id }))));
  await user.click(screen.getByRole("button", { name: "Name" }));
  expect(names()).toEqual(["Node 1", "node 2", "Node 10"]);
});

const col = (index: number) => document.querySelectorAll<HTMLElement>("col")[index]?.style.getPropertyValue("--col");

test("a column resized from the keyboard keeps its width, and its limits, in this browser", async () => {
  const user = userEvent.setup();
  const first = render(readingTable());
  expect(col(0)).toBe("150px");
  screen.getByRole("button", { name: "Name" }).focus();
  await user.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
  expect(col(0)).toBe("166px");
  expect(screen.getByText("Name: 166 pixels wide")).toBeTruthy();
  first.unmount();

  render(readingTable());
  expect(col(0)).toBe("166px");
  screen.getByRole("button", { name: "Name" }).focus();
  await user.keyboard(`{Shift>}${"{ArrowLeft}".repeat(20)}{/Shift}`);
  expect(col(0)).toBe("64px");
  // The last column fills what is left: it has no width to set.
  expect(col(2)).toBe("");
});

test("pinned row actions are as wide as their widest cell, and the column before them fills what is left", () => {
  const buttons: Record<string, number> = { ten: 32, two: 72 };
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function measure(this: Element) {
    return { width: buttons[this.textContent] ?? 0 } as DOMRect;
  });
  render(
    <DataTable
      id="pinned"
      data={readings}
      columns={[
        ...readingColumns.slice(0, 2),
        {
          id: "actions",
          cell: ({ row }: { row: { id: string } }) => <b>{row.id}</b>,
          meta: { pinned: true, fit: true },
        },
      ]}
      getRowId={(row) => row.id}
    />,
  );
  expect([col(0), col(1), col(2)]).toEqual(["150px", "", "102px"]);
  expect(screen.getByRole("columnheader", { name: "Value" }).querySelector(":scope > span[aria-hidden]")).toBeNull();
  vi.restoreAllMocks();
});

test("a dragged width is kept once the pointer is released", () => {
  const first = render(readingTable());
  const handle = screen.getByRole("columnheader", { name: "Name" }).querySelector(":scope > span[aria-hidden]")!;
  fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
  fireEvent.pointerMove(handle, { clientX: 160 });
  expect(col(0)).toBe("210px");
  fireEvent.pointerUp(handle);

  first.unmount();
  render(readingTable());
  expect(col(0)).toBe("210px");
});

test("Escape gives up a drag, and a double click restores the declared width", async () => {
  const user = userEvent.setup();
  render(readingTable());
  const handle = screen.getByRole("columnheader", { name: "Name" }).querySelector(":scope > span[aria-hidden]")!;
  const drag = (to: number) => {
    fireEvent.pointerDown(handle, { button: 0, clientX: 100 });
    fireEvent.pointerMove(handle, { clientX: to });
  };
  drag(160);
  fireEvent.pointerUp(handle);

  drag(400);
  await user.keyboard("{Escape}");
  fireEvent.pointerUp(handle);
  expect(col(0)).toBe("210px");

  await user.dblClick(handle);
  expect(col(0)).toBe("150px");
});

test("widths this browser holds in a shape the table doesn't know are ignored", () => {
  localStorage.setItem("table-widths:readings", '{"id":"wide","gone":90');
  render(readingTable());
  expect(col(0)).toBe("150px");
});

test("the arrow keys walk the cells from one Tab stop, which stays with its row", async () => {
  const user = userEvent.setup();
  const { rerender } = render(readingTable());
  await user.tab();
  expect(document.activeElement?.textContent).toBe("ten");
  await user.keyboard("{ArrowDown}{ArrowRight}{ArrowDown}");
  expect(document.activeElement?.textContent).toBe("2");
  await user.keyboard("{Home}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Name" }));
  await user.keyboard("{Control>}{End}{/Control}{Home}");
  expect(document.activeElement?.textContent).toBe("thirty");

  // Reordered by a refresh: the same row keeps the focus.
  rerender(readingTable([...readings].reverse()));
  expect(document.activeElement?.textContent).toBe("thirty");
  // Gone from it: the row now in its place takes over.
  rerender(readingTable(readings.slice(0, 2)));
  expect(document.activeElement?.textContent).toBe("ten");

  await user.tab();
  expect(screen.getByRole("grid").contains(document.activeElement)).toBe(false);
});

test("a cell with several controls is entered with Enter and left with Escape", async () => {
  const user = userEvent.setup();
  const act = vi.fn();
  render(
    <DataTable
      id="actions"
      data={rows(2)}
      columns={[
        { accessorKey: "id", header: "Name" },
        {
          id: "actions",
          header: "Actions",
          cell: () => (
            <>
              <button type="button">Edit</button>
              <button type="button" onClick={act}>
                Delete
              </button>
            </>
          ),
        },
      ]}
      getRowId={(row) => row.id}
    />,
  );
  await user.tab();
  await user.keyboard("{ArrowRight}");
  const cell = document.activeElement!;
  expect(cell.tagName).toBe("TD");
  await user.keyboard("{Enter}");
  expect(document.activeElement?.textContent).toBe("Edit");
  await user.tab();
  await user.keyboard("{Enter}");
  expect(act).toHaveBeenCalledOnce();
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(cell);
});

const selectable = (data: Array<Row>, seen: (ids: Array<string>) => void = () => {}) => (
  <DataTable
    id="selectable"
    data={data}
    columns={columns}
    getRowId={(row) => row.id}
    selection={{
      rowLabel: (row) => `Select ${row.id}`,
      canSelect: (row) => row.id !== "row 2",
      actions: (picked, setSelected) => {
        seen(picked.map((row) => row.id));
        return (
          <button type="button" onClick={() => setSelected(["row 1"])}>
            Keep one
          </button>
        );
      },
    }}
  />
);
const box = (name: string) => screen.getByRole("checkbox", { name });
const count = () => screen.queryAllByText(/selected$/)[0]?.textContent;

test("select all takes the page's selectable rows, and only those on screen reach the actions", async () => {
  const user = userEvent.setup();
  let last: Array<string> = [];
  const { rerender } = render(selectable(rows(30), (ids) => (last = ids)));
  await user.click(box("Select all rows on this page"));
  expect(count()).toBe("24 selected");
  expect(last).not.toContain("row 2");
  expect(last).not.toContain("row 26");

  await user.click(box("Select row 1"));
  expect(box("Select all rows on this page").getAttribute("aria-checked")).toBe("mixed");

  // A filter hides all but three; the rest stay picked and come back with it.
  rerender(selectable(rows(3), (ids) => (last = ids)));
  expect(last).toEqual(["row 3"]);
  rerender(selectable(rows(30), (ids) => (last = ids)));
  expect(count()).toBe("23 selected");

  await user.click(screen.getByRole("button", { name: "Keep one" }));
  expect(count()).toBe("1 selected");
  await user.click(screen.getByRole("button", { name: "Clear selection" }));
  expect(count()).toBeUndefined();
  // The bar held the focus and is gone.
  expect(screen.getByRole("grid").contains(document.activeElement)).toBe(true);
});

test("shift-click picks the rows in between", async () => {
  const user = userEvent.setup();
  render(selectable(rows(10)));
  await user.click(box("Select row 1"));
  await user.keyboard("{Shift>}");
  await user.click(box("Select row 5"));
  await user.keyboard("{/Shift}");
  expect(count()).toBe("4 selected");
  expect(box("Select row 2").getAttribute("aria-checked")).toBe("false");
});

test("nobody sees checkboxes when no row can be selected", () => {
  render(selectable([{ id: "row 2" }]));
  expect(screen.queryByRole("checkbox")).toBeNull();
});

test("while its rows load the header is there, and nothing says the table is empty", () => {
  const loading = (data?: Array<Row>) => (
    <DataTable id="test" data={data} columns={columns} getRowId={(row) => row.id} empty="No rows yet." />
  );
  const { rerender } = render(loading());
  expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy();
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("true");
  expect(screen.queryByText("No rows yet.")).toBeNull();

  rerender(loading(rows(1)));
  expect(screen.getByRole("grid").getAttribute("aria-busy")).toBe("false");
  expect(names()).toEqual(["row 1"]);

  rerender(loading([]));
  expect(screen.getByText("No rows yet.")).toBeTruthy();
});
