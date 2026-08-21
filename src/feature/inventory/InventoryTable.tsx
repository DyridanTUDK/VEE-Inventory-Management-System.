import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  PackageCheck,
  Plus,
  Trash2,
  Pencil,
  Warehouse,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { InventoryItem, InventoryTab, InventoryTransaction } from "../../types";
import { formatQuantity } from "../../lib/inventory/formatters";

interface InventoryTableProps {
  folder: InventoryTab;
  items: InventoryItem[];
  transactions: InventoryTransaction[];
  filteredItems: InventoryItem[];
  search: string;
  onSearchChange: (value: string) => void;
  onEnterInventory: () => void;
  onRename: () => void;
  onDelete: () => void;
  canDelete: boolean;
  onEdit: (item: InventoryItem) => void;
  onOpenItem: (item: InventoryItem) => void;
  onMovement: (item: InventoryItem, type: "add" | "deduct") => void;
}

export const InventoryTable: React.FC<InventoryTableProps> = ({
  folder,
  items,
  transactions,
  filteredItems,
  search,
  onSearchChange,
  onEnterInventory,
  onRename,
  onDelete,
  canDelete,
  onEdit,
  onOpenItem,
  onMovement,
}) => (
  <main className="mx-auto max-w-[1440px] px-4 pb-8 pt-4 sm:px-6 lg:px-7">
    <section className="rounded-md border border-[#D7DEE7] bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[#E7EBF0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-[#EAF3FB] text-[#005AAA]">
            <Warehouse className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-[#101820]">
              {folder.name}
            </h2>
            <p className="mt-0.5 text-[10px] text-[#98A2B3]">
              {transactions.length} recorded movement
              {transactions.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Input
            aria-label="Search items"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search items"
            className="h-8 w-48 text-xs"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onEnterInventory}
          >
            <Plus className="h-3.5 w-3.5" /> Enter inventory
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-b border-[#E7EBF0] bg-[#F8FAFC] px-4 py-2">
        <p className="text-[10px] text-[#667085]">
          Showing{" "}
          <span className="font-bold text-[#344054]">
            {filteredItems.length}
          </span>{" "}
          of {items.length} items
        </p>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onRename}
            className="text-[10px]"
          >
            <Pencil className="h-3 w-3" /> Rename
          </Button>
          {canDelete && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onDelete}
              className="text-[10px] text-[#B42318]"
            >
              <Trash2 className="h-3 w-3" /> Delete folder
            </Button>
          )}
        </div>
      </div>
      {filteredItems.length === 0 ? (
        <div className="px-4 py-14 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-[#EAF3FB] text-[#005AAA]">
            <PackageCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-bold text-[#344054]">
            {items.length === 0
              ? "This folder is ready for inventory"
              : "No items found"}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#667085]">
            {items.length === 0
              ? "Enter your first item to start keeping a digital count."
              : "Try another search term."}
          </p>
          {items.length === 0 && (
            <Button type="button" onClick={onEnterInventory} className="mt-4">
              <Plus className="h-3.5 w-3.5" /> Enter first item
            </Button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[920px] w-full text-left">
            <thead className="border-b border-[#E7EBF0] bg-[#F8FAFC]">
              <tr>
                {[
                  "Code",
                  "Name",
                  "Price / unit",
                  "Total price",
                  "Total quantity",
                  "Add",
                  "Deduct",
                  "Edit",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-4 py-2.5 text-right text-[10px] font-bold uppercase tracking-[0.1em] text-[#667085] first:text-left"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EBF0]">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#FBFCFD]">
                  <td className="px-4 py-3 align-middle">
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => onOpenItem(item)}
                      className="h-auto p-0 font-mono text-[10px] font-bold"
                    >
                      {item.productCode}
                    </Button>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onOpenItem(item)}
                      className="h-auto justify-start p-0 text-left"
                    >
                      <span>
                        <span className="block text-xs font-extrabold text-[#344054]">
                          {item.name}
                        </span>
                        <span className="mt-0.5 block text-[10px] text-[#98A2B3]">
                          {item.unit}
                        </span>
                      </span>
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-semibold text-[#344054]">
                    BDT {formatQuantity(item.pricePerUnit)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-extrabold text-[#101820]">
                    BDT {formatQuantity(item.pricePerUnit * item.quantity)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <p className="text-sm font-extrabold text-[#101820]">
                      {formatQuantity(item.quantity, item.unit)}
                    </p>
                    <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
                      {item.unit}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onMovement(item, "add")}
                      className="text-[10px]"
                    >
                      <ArrowUpRight className="h-3 w-3" /> Add
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onMovement(item, "deduct")}
                      className="bg-[#C35A15] text-[10px] hover:bg-[#A7470E]"
                    >
                      <ArrowDownLeft className="h-3 w-3" /> Deduct
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(item)}
                      className="text-[10px]"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  </main>
);
