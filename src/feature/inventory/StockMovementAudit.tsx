import React, { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  FileDown,
  History,
  ListChecks,
  Printer,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  InventoryItem,
  InventoryTab,
  InventoryTransaction,
} from "../../types";
import {
  csvEscape,
  escapeHtml,
  formatQuantity,
  formatTime,
} from "../../lib/inventory/formatters";

export const StockMovementAudit: React.FC<{
  tabs: InventoryTab[];
  items: InventoryItem[];
  transactions: InventoryTransaction[];
  loading: boolean;
  hasMore: boolean;
  error: string;
  onLoadMore: () => void;
}> = ({ tabs, items, transactions, loading, hasMore, error, onLoadMore }) => {
  const [dateFilter, setDateFilter] = useState("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [directionFilter, setDirectionFilter] = useState<
    "all" | "add" | "deduct"
  >("all");
  const [search, setSearch] = useState("");
  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );
  const folderMap = useMemo(
    () => new Map(tabs.map((tab) => [tab.id, tab])),
    [tabs],
  );
  const dates = useMemo<string[]>(
    () =>
      Array.from(
        new Set<string>(
          transactions.map((transaction) => transaction.createdAt.slice(0, 10)),
        ),
      ).sort((a, b) => b.localeCompare(a)),
    [transactions],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...transactions]
      .filter(
        (transaction) =>
          dateFilter === "all" ||
          transaction.createdAt.slice(0, 10) === dateFilter,
      )
      .filter(
        (transaction) =>
          folderFilter === "all" || transaction.tabId === folderFilter,
      )
      .filter(
        (transaction) =>
          directionFilter === "all" || transaction.type === directionFilter,
      )
      .filter((transaction) => {
        if (!query) return true;
        const item = itemMap.get(transaction.itemId);
        const folder = folderMap.get(transaction.tabId);
        return [
          item?.name,
          item?.productCode,
          folder?.name,
          transaction.note,
          transaction.createdBy,
        ].some((value) => value?.toLowerCase().includes(query));
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    dateFilter,
    directionFilter,
    folderFilter,
    folderMap,
    itemMap,
    search,
    transactions,
  ]);
  const grouped = useMemo(() => {
    const map = new Map<string, InventoryTransaction[]>();
    filtered.forEach((transaction) =>
      map.set(transaction.createdAt.slice(0, 10), [
        ...(map.get(transaction.createdAt.slice(0, 10)) || []),
        transaction,
      ]),
    );
    return Array.from(map.entries());
  }, [filtered]);
  const exportRows = () =>
    filtered.map((transaction) => {
      const item = itemMap.get(transaction.itemId);
      const folder = folderMap.get(transaction.tabId);
      return [
        transaction.createdAt.slice(0, 10),
        formatTime(transaction.createdAt),
        item?.productCode || "",
        item?.name || "Unknown item",
        folder?.name || "Unknown folder",
        transaction.type === "add" ? "Came in" : "Went out",
        transaction.quantity,
        item?.unit || "units",
        transaction.balanceAfter,
        transaction.note,
        transaction.createdBy,
      ];
    });
  const downloadCsv = () => {
    const csv = `\uFEFF${[["Date", "Time", "Product code", "Item", "Folder", "Direction", "Quantity", "Unit", "Balance after", "Note", "Operator"], ...exportRows()].map((row) => row.map(csvEscape).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  const printReport = () => {
    const printWindow = window.open("", "_blank", "width=1200,height=800");
    if (!printWindow) return;
    const rows = exportRows()
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
      )
      .join("");
    printWindow.document.write(
      `<html><head><title>Stock movements</title><style>body{font-family:Arial;font-size:11px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d7dee7;padding:6px;text-align:left}th{background:#f2f4f7}</style></head><body><h1>Stock movements</h1><p>${filtered.length} entries</p><table><thead><tr>${["Date", "Time", "Product code", "Item", "Folder", "Direction", "Quantity", "Unit", "Balance", "Note", "Operator"].map((heading) => `<th>${heading}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></body></html>`,
    );
    printWindow.document.close();
    printWindow.print();
  };
  const dateLabel = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-7">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#005AAA]">
            Daily audit
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.05em] text-[#101820]">
            Stock movements
          </h1>
          <p className="mt-1 text-xs text-[#667085]">
            A record of everything that came in and went out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={downloadCsv}
          >
            <FileDown className="h-3.5 w-3.5" /> Excel CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={printReport}
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </Button>
        </div>
      </div>
      <section className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-[#D7DEE7] bg-white px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
            Entries shown
          </span>
          <p className="mt-2 text-xl font-extrabold text-[#101820]">
            {filtered.length}
          </p>
        </div>
        <div className="rounded-md border border-[#C9DDF0] bg-[#F2F8FD] px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#005AAA]">
            Came in
          </span>
          <p className="mt-2 text-xl font-extrabold text-[#005AAA]">
            {
              filtered.filter((transaction) => transaction.type === "add")
                .length
            }
          </p>
        </div>
        <div className="rounded-md border border-[#F2D5B8] bg-[#FFF8F0] px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#C35A15]">
            Went out
          </span>
          <p className="mt-2 text-xl font-extrabold text-[#C35A15]">
            {
              filtered.filter((transaction) => transaction.type === "deduct")
                .length
            }
          </p>
        </div>
      </section>
      {error && <div role="alert" className="mb-4 rounded-md border border-[#F2D5B8] bg-[#FFF8F0] px-4 py-3 text-xs text-[#9A3412]">{error}</div>}
      <section className="rounded-md border border-[#D7DEE7] bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E7EBF0] px-4 py-3">
          <ListChecks className="h-4 w-4 text-[#005AAA]" />
          <Input
            aria-label="Search activity"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search activity"
            className="h-8 w-44 text-xs"
          />
          <Select value={dateFilter} onValueChange={setDateFilter}>
            <SelectTrigger className="h-8 w-auto min-w-28 text-xs">
              <SelectValue placeholder="All dates" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All dates</SelectItem>
              {dates.map((date) => (
                <SelectItem key={date} value={date}>
                  {dateLabel(date)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={folderFilter} onValueChange={setFolderFilter}>
            <SelectTrigger className="h-8 w-auto min-w-28 text-xs">
              <SelectValue placeholder="All folders" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All folders</SelectItem>
              {tabs.map((tab) => (
                <SelectItem key={tab.id} value={tab.id}>
                  {tab.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={directionFilter}
            onValueChange={(value) =>
              setDirectionFilter(value as "all" | "add" | "deduct")
            }
          >
            <SelectTrigger className="h-8 w-auto min-w-28 text-xs">
              <SelectValue placeholder="All movement" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All movement</SelectItem>
              <SelectItem value="add">Came in</SelectItem>
              <SelectItem value="deduct">Went out</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {grouped.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <History className="mx-auto h-6 w-6 text-[#98A2B3]" />
            <p className="mt-3 text-sm font-bold text-[#344054]">
              No movements found
            </p>
            <p className="mt-1 text-xs text-[#667085]">
              Try a different filter or record your first stock movement.
            </p>
          </div>
        ) : (
          grouped.map(([date, dayTransactions]) => (
            <div key={date}>
              <div className="flex items-center justify-between border-b border-[#E7EBF0] bg-[#F8FAFC] px-4 py-2">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#344054]">
                  {dateLabel(date)}
                </p>
                <span className="text-[10px] text-[#98A2B3]">
                  {dayTransactions.length} entries
                </span>
              </div>
              <div className="divide-y divide-[#E7EBF0]">
                {dayTransactions.map((transaction) => {
                  const item = itemMap.get(transaction.itemId);
                  const folder = folderMap.get(transaction.tabId);
                  const isAdd = transaction.type === "add";
                  return (
                    <div
                      key={transaction.id}
                      className="grid gap-3 px-4 py-3 sm:grid-cols-[100px_minmax(0,1fr)_130px_130px_minmax(0,1fr)] sm:items-center"
                    >
                      <div>
                        <p className="text-[10px] font-bold text-[#344054]">
                          {formatTime(transaction.createdAt)}
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#98A2B3]">
                          {transaction.createdBy}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#344054]">
                          {item?.name || "Unknown item"}
                        </p>
                        <p className="truncate font-mono text-[10px] text-[#005AAA]">
                          {item?.productCode || "No code"}
                        </p>
                        <p className="truncate text-[10px] text-[#98A2B3]">
                          {folder?.name || "Unknown folder"}
                        </p>
                      </div>
                      <span
                        className={`inline-flex w-fit items-center gap-1 rounded px-2 py-1 text-[10px] font-bold ${isAdd ? "bg-[#EAF3FB] text-[#005AAA]" : "bg-[#FFF3E8] text-[#C35A15]"}`}
                      >
                        {isAdd ? (
                          <ArrowUpRight className="h-3 w-3" />
                        ) : (
                          <ArrowDownLeft className="h-3 w-3" />
                        )}
                        {isAdd ? "Came in" : "Went out"}
                      </span>
                      <div>
                        <p
                          className={`text-sm font-extrabold ${isAdd ? "text-[#005AAA]" : "text-[#C35A15]"}`}
                        >
                          {isAdd ? "+" : "-"}
                          {formatQuantity(transaction.quantity)}
                        </p>
                        <p className="text-[9px] font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
                          {item?.unit || "units"} - bal.{" "}
                          {formatQuantity(transaction.balanceAfter)}
                        </p>
                      </div>
                      <p className="truncate text-xs font-semibold text-[#667085]">
                        {transaction.note}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>
      {hasMore && <div className="mt-4 flex justify-center"><Button type="button" variant="outline" onClick={onLoadMore} disabled={loading}>{loading ? 'Loading more activity…' : 'Load more activity'}</Button></div>}
    </main>
  );
};
