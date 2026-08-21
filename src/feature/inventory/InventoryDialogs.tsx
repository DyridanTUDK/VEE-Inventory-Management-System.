import React from "react";
import { useForm } from "@tanstack/react-form";
import { ArrowDownLeft, ArrowUpRight, Trash2 } from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { FormItem, FormLabel, FormMessage } from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Textarea } from "../../components/ui/textarea";
import {
  InventoryItem,
  InventoryItemUpdateInput,
  InventoryTabType,
  InventoryTransaction,
} from "../../types";
import {
  formatQuantity,
  formatTime,
  limitToDecimals,
  normalizeDecimals,
} from "../../lib/inventory/formatters";
import {
  inventoryUnitOptions,
  isWholeNumberUnit,
  quantityDecimalPlaces,
} from "../../lib/inventory/inventory-units";

export const InventoryModal: React.FC<{
  title: string;
  eyebrow?: string;
  onClose: () => void;
  children: React.ReactNode;
  width?: string;
}> = ({ title, eyebrow, onClose, children, width = "max-w-lg" }) => (
  <Dialog
    open
    onOpenChange={(open) => {
      if (!open) onClose();
    }}
  >
    <DialogContent className={width}>
      <DialogHeader>
        {eyebrow && (
          <DialogDescription className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#005AAA]">
            {eyebrow}
          </DialogDescription>
        )}
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      {children}
    </DialogContent>
  </Dialog>
);

export const ConfirmationDialog: React.FC<{
  title: string;
  description: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ title, description, confirmLabel, onClose, onConfirm }) => (
  <Dialog
    open
    onOpenChange={(open) => {
      if (!open) onClose();
    }}
  >
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" variant="destructive" onClick={onConfirm}>
          <Trash2 className="h-3.5 w-3.5" />
          {confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export const FolderModal: React.FC<{
  mode: "create" | "rename";
  initialName: string;
  initialType: InventoryTabType;
  error: string;
  onClose: () => void;
  onSubmit: (name: string, type: InventoryTabType) => void;
}> = ({ mode, initialName, initialType, error, onClose, onSubmit }) => {
  const form = useForm({
    defaultValues: { name: initialName, type: initialType },
    validators: {
      onSubmit: ({ value }) =>
        value.name.trim() ? undefined : "Give this folder a name.",
    },
    onSubmit: ({ value }) => onSubmit(value.name, value.type),
  });
  return (
    <InventoryModal
      title={mode === "create" ? "Create new folder" : "Rename folder"}
      eyebrow="Inventory setup"
      onClose={onClose}
      width="max-w-md"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) =>
              value.trim() ? undefined : "Folder name is required.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Folder name</FormLabel>
              <Input
                autoFocus
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                placeholder="e.g. Factory floor"
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        {mode === "create" && (
          <form.Field name="type">
            {(field) => (
              <FormItem>
                <FormLabel>Folder purpose</FormLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) =>
                    field.handleChange(value as InventoryTabType)
                  }
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Choose a purpose" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="category">Category</SelectItem>
                    <SelectItem value="location">Location</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>
            )}
          </form.Field>
        )}
        {error && (
          <p className="rounded-md border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B42318]">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {mode === "create" ? "Create folder" : "Save name"}
          </Button>
        </DialogFooter>
      </form>
    </InventoryModal>
  );
};

export const InventoryItemModal: React.FC<{
  folderName: string;
  error: string;
  onClose: () => void;
  onSubmit: (
    name: string,
    productCode: string,
    unit: string,
    pricePerUnit: number,
    quantity: number,
  ) => void;
}> = ({ folderName, error, onClose, onSubmit }) => {
  const form = useForm({
    defaultValues: {
      name: "",
      productCode: "",
      unit: "Pcs",
      pricePerUnit: "0",
      quantity: "0",
    },
    validators: {
      onSubmit: ({ value }) => {
        if (!value.name.trim()) return "Add an item name.";
        if (!value.productCode.trim()) return "Add a product code.";
        if (!value.unit.trim()) return "Choose how this item is counted.";
        if (
          !Number.isFinite(Number(value.pricePerUnit)) ||
          Number(value.pricePerUnit) < 0
        )
          return "Price per unit must be zero or greater.";
        if (
          !Number.isFinite(Number(value.quantity)) ||
          Number(value.quantity) < 0
        )
          return "Opening quantity must be zero or greater.";
        return undefined;
      },
    },
    onSubmit: ({ value }) =>
      onSubmit(
        value.name,
        value.productCode,
        value.unit,
        Number(value.pricePerUnit),
        Number(value.quantity),
      ),
  });
  return (
    <InventoryModal
      title="Enter inventory"
      eyebrow={folderName}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <div className="rounded-md border border-[#C9DDF0] bg-[#F2F8FD] px-3 py-2.5 text-xs leading-5 text-[#35627F]">
          Enter the item once. Future changes are recorded as stock movements.
        </div>
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) =>
              value.trim() ? undefined : "Item name is required.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Item name</FormLabel>
              <Input
                autoFocus
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                placeholder="e.g. Copper cable"
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <form.Field
            name="productCode"
            validators={{
              onChange: ({ value }) =>
                value.trim() ? undefined : "Product code is required.",
            }}
          >
            {(field) => (
              <FormItem>
                <FormLabel>Product code</FormLabel>
                <Input
                  value={field.state.value}
                  onChange={(event) =>
                    field.handleChange(event.target.value.toUpperCase())
                  }
                  onBlur={field.handleBlur}
                  placeholder="e.g. FG-MCB-16A"
                  className="font-mono uppercase"
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>
            )}
          </form.Field>
          <form.Field
            name="pricePerUnit"
            validators={{
              onChange: ({ value }) =>
                Number.isFinite(Number(value)) && Number(value) >= 0
                  ? undefined
                  : "Price must be zero or greater.",
            }}
          >
            {(field) => (
              <FormItem>
                <FormLabel>Price per unit (BDT)</FormLabel>
                <Input
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                  type="number"
                  min="0"
                  step="0.1"
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>
            )}
          </form.Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <form.Field
            name="unit"
            validators={{
              onChange: ({ value }) =>
                value.trim() ? undefined : "Choose how this item is counted.",
            }}
          >
            {(field) => (
              <FormItem>
                <FormLabel>Unit</FormLabel>
                <Select
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value);
                    form.setFieldValue(
                      "quantity",
                      normalizeDecimals(
                        form.getFieldValue("quantity"),
                        quantityDecimalPlaces(value),
                      ),
                    );
                  }}
                >
                  <SelectTrigger onBlur={field.handleBlur}>
                    <SelectValue placeholder="Choose a unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {inventoryUnitOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>
            )}
          </form.Field>
          <form.Field
            name="quantity"
            validators={{
              onChange: ({ value }) =>
                Number.isFinite(Number(value)) && Number(value) >= 0
                  ? undefined
                  : "Quantity must be zero or greater.",
            }}
          >
            {(field) => (
              <FormItem>
                <FormLabel>Opening quantity</FormLabel>
                <Input
                  value={field.state.value}
                  onChange={(event) => {
                    const unit = form.getFieldValue("unit");
                    field.handleChange(
                      limitToDecimals(
                        event.target.value,
                        quantityDecimalPlaces(unit),
                      ),
                    );
                  }}
                  onBlur={() => {
                    const unit = form.getFieldValue("unit");
                    field.handleBlur();
                    field.handleChange(
                      normalizeDecimals(
                        field.state.value,
                        quantityDecimalPlaces(unit),
                      ),
                    );
                  }}
                  type="number"
                  min="0"
                  step={
                    isWholeNumberUnit(form.getFieldValue("unit")) ? "1" : "0.1"
                  }
                  inputMode={
                    isWholeNumberUnit(form.getFieldValue("unit"))
                      ? "numeric"
                      : "decimal"
                  }
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <FormMessage>{field.state.meta.errors[0]}</FormMessage>
              </FormItem>
            )}
          </form.Field>
        </div>
        {error && (
          <p className="rounded-md border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B42318]">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save item</Button>
        </DialogFooter>
      </form>
    </InventoryModal>
  );
};

export const InventoryEditItemModal: React.FC<{
  item: InventoryItem;
  error: string;
  onClose: () => void;
  onSubmit: (input: InventoryItemUpdateInput) => void;
  onDelete: () => void;
  canDelete: boolean;
}> = ({ item, error, onClose, onSubmit, onDelete, canDelete }) => {
  const form = useForm({
    defaultValues: {
      name: item.name,
      productCode: item.productCode,
      unit: item.unit,
      pricePerUnit: String(item.pricePerUnit),
    },
    validators: {
      onSubmit: ({ value }) => {
        if (!value.name.trim()) return "Add an item name.";
        if (!value.productCode.trim()) return "Add a product code.";
        if (!value.unit.trim()) return "Choose how this item is counted.";
        if (
          !Number.isFinite(Number(value.pricePerUnit)) ||
          Number(value.pricePerUnit) < 0
        )
          return "Price must be zero or greater.";
        return undefined;
      },
    },
    onSubmit: ({ value }) =>
      onSubmit({
        name: value.name,
        productCode: value.productCode,
        unit: value.unit,
        pricePerUnit: Number(value.pricePerUnit),
      }),
  });
  return (
    <InventoryModal
      title="Edit item"
      eyebrow="Update product details"
      onClose={onClose}
      width="max-w-md"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <form.Field
          name="name"
          validators={{
            onChange: ({ value }) =>
              value.trim() ? undefined : "Item name is required.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Item name</FormLabel>
              <Input
                autoFocus
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        <form.Field
          name="productCode"
          validators={{
            onChange: ({ value }) =>
              value.trim() ? undefined : "Product ID is required.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Product ID</FormLabel>
              <Input
                value={field.state.value}
                onChange={(event) =>
                  field.handleChange(event.target.value.toUpperCase())
                }
                onBlur={field.handleBlur}
                className="font-mono uppercase"
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        <form.Field
          name="unit"
          validators={{
            onChange: ({ value }) =>
              value.trim() ? undefined : "Choose how this item is counted.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Unit</FormLabel>
              <Select
                value={field.state.value}
                onValueChange={(value) => field.handleChange(value)}
              >
                <SelectTrigger onBlur={field.handleBlur}>
                  <SelectValue placeholder="Choose a unit" />
                </SelectTrigger>
                <SelectContent>
                  {inventoryUnitOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        <form.Field
          name="pricePerUnit"
          validators={{
            onChange: ({ value }) =>
              Number.isFinite(Number(value)) && Number(value) >= 0
                ? undefined
                : "Price must be zero or greater.",
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Price per unit (BDT)</FormLabel>
              <Input
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                type="number"
                min="0"
                step="0.1"
                aria-invalid={field.state.meta.errors.length > 0}
              />
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        {error && (
          <p className="rounded-md border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B42318]">
            {error}
          </p>
        )}
        <DialogFooter className="sm:justify-between">
          {canDelete && <Button type="button" variant="ghost" onClick={onDelete} className="mr-auto text-[#B42318] hover:bg-[#FFF5F5] hover:text-[#B42318]"><Trash2 className="h-3.5 w-3.5" /> Delete item</Button>}
          <div className="flex items-center gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit">Save changes</Button></div>
        </DialogFooter>
      </form>
    </InventoryModal>
  );
};

export const MovementModal: React.FC<{
  item: InventoryItem;
  type: "add" | "deduct";
  error: string;
  onClose: () => void;
  onSubmit: (quantity: number, note: string) => Promise<void>;
}> = ({ item, type, error, onClose, onSubmit }) => {
  const isAdd = type === "add";
  const decimalPlaces = quantityDecimalPlaces(item.unit);
  const wholeNumber = isWholeNumberUnit(item.unit);
  const form = useForm({
    defaultValues: { quantity: "", note: "" },
    validators: {
      onSubmit: ({ value }) => {
        const quantity = Number(value.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0)
          return "Enter a quantity greater than zero.";
        return undefined;
      },
    },
    onSubmit: async ({ value }) => onSubmit(Number(value.quantity), value.note),
  });
  return (
    <InventoryModal
      title={isAdd ? "Add stock" : "Deduct stock"}
      eyebrow={item.name}
      onClose={onClose}
      width="max-w-md"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-4"
      >
        <div
          className={`flex items-center justify-between rounded-md border px-3 py-3 ${isAdd ? "border-[#C9DDF0] bg-[#F2F8FD]" : "border-[#F2D5B8] bg-[#FFF8F0]"}`}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
              Last loaded balance
            </p>
            <p className="mt-1 text-xl font-bold text-[#101820]">
              {formatQuantity(item.quantity, item.unit)}{" "}
              <span className="text-xs font-semibold text-[#667085]">
                {item.unit}
              </span>
            </p>
          </div>
          {isAdd ? (
            <ArrowUpRight className="h-5 w-5 text-[#005AAA]" />
          ) : (
            <ArrowDownLeft className="h-5 w-5 text-[#C35A15]" />
          )}
        </div>
        <form.Field
          name="quantity"
          validators={{
            onChange: ({ value }) => {
              const quantity = Number(value);
              if (!Number.isFinite(quantity) || quantity <= 0)
                return "Enter a quantity greater than zero.";
              return undefined;
            },
          }}
        >
          {(field) => (
            <FormItem>
              <FormLabel>Quantity to {isAdd ? "add" : "deduct"}</FormLabel>
              <div className="relative">
                <Input
                  autoFocus
                  value={field.state.value}
                  onChange={(event) =>
                    field.handleChange(
                      limitToDecimals(event.target.value, decimalPlaces),
                    )
                  }
                  onBlur={() => {
                    field.handleBlur();
                    field.handleChange(
                      normalizeDecimals(field.state.value, decimalPlaces),
                    );
                  }}
                  type="number"
                  min={wholeNumber ? "1" : "0.1"}
                  step={wholeNumber ? "1" : "0.1"}
                  inputMode={wholeNumber ? "numeric" : "decimal"}
                  className="h-11 pr-14 text-base font-bold"
                  aria-invalid={field.state.meta.errors.length > 0}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#98A2B3]">
                  {item.unit}
                </span>
              </div>
              <FormMessage>{field.state.meta.errors[0]}</FormMessage>
            </FormItem>
          )}
        </form.Field>
        <p className="text-[11px] leading-4 text-[#667085]">
          The latest balance will be checked when you save.
        </p>
        <form.Field name="note">
          {(field) => (
            <FormItem>
              <FormLabel>
                Note{" "}
                <span className="font-normal normal-case tracking-normal">
                  (optional)
                </span>
              </FormLabel>
              <Textarea
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                rows={2}
                placeholder={
                  isAdd
                    ? "e.g. Received from supplier"
                    : "e.g. Issued to production"
                }
              />
            </FormItem>
          )}
        </form.Field>
        {error && (
          <p className="rounded-md border border-[#F2C6C6] bg-[#FFF5F5] px-3 py-2 text-xs text-[#B42318]">
            {error}
          </p>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className={isAdd ? "" : "bg-[#C35A15] hover:bg-[#A7470E]"}
              >
                {isSubmitting ? "Saving…" : isAdd ? "Add stock" : "Deduct stock"}
              </Button>
            </DialogFooter>
          )}
        </form.Subscribe>
      </form>
    </InventoryModal>
  );
};

export const InventoryDetailDialog: React.FC<{
  item: InventoryItem;
  folderName: string;
  transactions: InventoryTransaction[];
  onClose: () => void;
  onAdd: () => void;
  onDeduct: () => void;
  onDelete: () => void;
  canDelete: boolean;
}> = ({
  item,
  folderName,
  transactions,
  onClose,
  onAdd,
  onDeduct,
  onDelete,
  canDelete,
}) => (
  <InventoryModal
    title={item.name}
    eyebrow={`${folderName} - ${item.productCode}`}
    onClose={onClose}
    width="max-w-xl"
  >
    <div className="mb-5 flex flex-col justify-between gap-3 rounded-md border border-[#C9DDF0] bg-[#F2F8FD] p-4 sm:flex-row sm:items-center">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
          Current balance
        </p>
        <p className="mt-1 text-3xl font-extrabold text-[#005AAA]">
          {formatQuantity(item.quantity, item.unit)}{" "}
          <span className="text-sm font-semibold text-[#667085]">
            {item.unit}
          </span>
        </p>
        <p className="mt-1 text-[10px] font-semibold text-[#667085]">
          Price per unit: BDT {formatQuantity(item.pricePerUnit)}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button type="button" variant="secondary" size="sm" onClick={onAdd}>
          <ArrowUpRight className="h-3 w-3" /> Add
        </Button>
        {canDelete && <Button
          type="button"
          size="sm"
          onClick={onDeduct}
          className="bg-[#C35A15] hover:bg-[#A7470E]"
        >
          <ArrowDownLeft className="h-3 w-3" /> Deduct
        </Button>}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDelete}
          className="text-[#B42318]"
        >
          <Trash2 className="h-3 w-3" /> Delete
        </Button>
      </div>
    </div>
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-extrabold text-[#344054]">
          Movement history
        </h3>
        <span className="text-[10px] text-[#98A2B3]">
          {transactions.length} records
        </span>
      </div>
      {transactions.length ? (
        <div className="divide-y divide-[#E7EBF0]">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-2.5"
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-md ${transaction.type === "add" ? "bg-[#EAF3FB] text-[#005AAA]" : "bg-[#FFF3E8] text-[#C35A15]"}`}
              >
                {transaction.type === "add" ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownLeft className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#344054]">
                  {transaction.note}
                </p>
                <p className="mt-0.5 text-[11px] text-[#98A2B3]">
                  {transaction.createdBy} - {formatTime(transaction.createdAt)}
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-xs font-bold ${transaction.type === "add" ? "text-[#005AAA]" : "text-[#C35A15]"}`}
                >
                  {transaction.type === "add" ? "+" : "-"}
                  {formatQuantity(transaction.quantity, item.unit)}
                </p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
                  Bal. {formatQuantity(transaction.balanceAfter, item.unit)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-md bg-[#F8FAFC] px-3 py-4 text-center text-xs text-[#667085]">
          No stock movements recorded yet.
        </p>
      )}
    </div>
  </InventoryModal>
);
