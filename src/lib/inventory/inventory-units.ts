export type InventoryUnitKind = 'whole' | 'measured';

export type InventoryUnitOption = {
  value: string;
  label: string;
  kind: InventoryUnitKind;
};

export const inventoryUnitOptions: InventoryUnitOption[] = [
  { value: 'Pcs', label: 'Pieces (Pcs)', kind: 'whole' },
  { value: 'Box', label: 'Boxes (Box)', kind: 'whole' },
  { value: 'Pack', label: 'Packs (Pack)', kind: 'whole' },
  { value: 'Set', label: 'Sets (Set)', kind: 'whole' },
  { value: 'Kg', label: 'Kilograms (kg)', kind: 'measured' },
  { value: 'g', label: 'Grams (g)', kind: 'measured' },
  { value: 'm', label: 'Meters (m)', kind: 'measured' },
  { value: 'L', label: 'Liters (L)', kind: 'measured' },
  { value: 'ft', label: 'Feet (ft)', kind: 'measured' },
];

const wholeNumberUnits = new Set(['pcs', 'pc', 'piece', 'pieces', 'box', 'boxes', 'pack', 'packs', 'set', 'sets']);

export const isWholeNumberUnit = (unit: string) => wholeNumberUnits.has(unit.trim().toLowerCase());
export const quantityDecimalPlaces = (unit: string) => isWholeNumberUnit(unit) ? 0 : 1;
