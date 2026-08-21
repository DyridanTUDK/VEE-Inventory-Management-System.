import { InventoryTabType } from '../../types';
import { isWholeNumberUnit } from './inventory-units';

export const formatQuantity = (value: number, unit?: string) => value.toLocaleString(undefined, { minimumFractionDigits: unit && isWholeNumberUnit(unit) ? 0 : 1, maximumFractionDigits: unit && isWholeNumberUnit(unit) ? 0 : 1 });

export const limitToDecimals = (value: string, decimalPlaces: number) => {
  const cleaned = value.replace(/[^\d.]/g, '');
  const [whole = '', fraction] = cleaned.split('.');
  return fraction === undefined || decimalPlaces === 0 ? whole : `${whole || '0'}.${fraction.slice(0, decimalPlaces)}`;
};

export const normalizeDecimals = (value: string, decimalPlaces: number) => {
  if (!value.trim()) return '';
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(decimalPlaces) : value;
};

export const limitToOneDecimal = (value: string) => limitToDecimals(value, 1);
export const normalizeOneDecimal = (value: string) => normalizeDecimals(value, 1);
export const formatMoney = (value: number) => `BDT ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
export const formatFolderType = (type: InventoryTabType) => type.charAt(0).toUpperCase() + type.slice(1);
export const formatTime = (value: string) => { const date = new Date(value.replace(' ', 'T')); return Number.isNaN(date.getTime()) ? value : date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); };
export const csvEscape = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character] || character));
