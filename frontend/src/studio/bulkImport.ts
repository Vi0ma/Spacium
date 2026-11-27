import Papa from 'papaparse';
import {itemTemplate, instanceFromTemplate} from './catalogDrag';
import {orientations} from '../types';
import type {Box, Size} from '../types';

export const columns = ['reference', 'name', 'width', 'height', 'depth', 'weight', 'quantity'] as const;
export const dimensions = {mm: 0, cm: 1, m: 3};
export const weights = {kg: 3, g: 0};
export const inventoryLimit = 500;
export const rowLimit = 500;
export const fileLimit = 2 * 1024 * 1024;
export type Sheet = {name: string; rows: unknown[][]; csv?: boolean};

const header = (cell: unknown) => typeof cell === 'string' ? cell.trim().toLowerCase() : '';
const blank = (cell: unknown) => cell == null || (typeof cell === 'string' && !cell.trim());

export function parseCsv(source: string): Sheet {
  const candidates = [',', ';'].map(delimiter => Papa.parse<string[]>(source.trimEnd(), {delimiter, preview: rowLimit + 2}));
  const score = (result: typeof candidates[number]) =>
    (result.data[0] ?? []).filter(cell => columns.some(column => column === header(cell))).length;
  const parsed = candidates.sort((a, b) => score(b) - score(a))[0];
  if (parsed.errors.length) throw new Error('The CSV contains malformed quoting or records.');
  return {name: '', rows: parsed.data, csv: true};
}

// Shift decimal digits without rounding or treating grouping separators as decimals.
function positiveInteger(cell: unknown, shift: number, max: number) {
  if (typeof cell !== 'number' && typeof cell !== 'string') return undefined;
  const match = /^(\d+)(?:\.(\d+))?$/.exec(String(cell).trim());
  if (!match) return undefined;
  const [, whole, fraction = ''] = match;
  if (/[1-9]/.test(fraction.slice(shift))) return undefined;
  const value = Number(whole + fraction.slice(0, shift).padEnd(shift, '0'));
  return value >= 1 && value <= max ? value : undefined;
}

export function previewImport(sheet: Sheet, dimension: keyof typeof dimensions, weight: keyof typeof weights, existing: number) {
  const headers = (sheet.rows[0] ?? []).map(header);
  if (sheet.rows.length === 0 || sheet.rows.every(row => row.every(blank))) throw new Error('The file or worksheet is empty.');
  if (sheet.rows.length > rowLimit + 1) {
    throw new Error(`Use at most ${rowLimit} rows below the header.`);
  }
  const missing = columns.filter(column => !headers.includes(column));
  if (missing.length) throw new Error(`Missing required columns: ${missing.join(', ')}.`);
  if (columns.some(column => headers.indexOf(column) !== headers.lastIndexOf(column))) throw new Error('Each required column must appear only once.');
  const rows = sheet.rows.slice(1).flatMap((cells, index) => {
    if (cells.every(blank)) return [];
    const values = columns.map(column => cells[headers.indexOf(column)]);
    const [rawReference, rawName, width, height, depth, rawWeight, rawQuantity] = values;
    const reference = typeof rawReference === 'string' || typeof rawReference === 'number' ? String(rawReference).trim() : '';
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const [w, h, d] = [width, height, depth].map(cell => positiveInteger(cell, dimensions[dimension], 1_000_000));
    const size: Size | undefined = w && h && d ? {width: w, height: h, depth: d} : undefined;
    const weightGrams = positiveInteger(rawWeight, weights[weight], 1_000_000_000);
    const quantity = positiveInteger(rawQuantity, 0, inventoryLimit);
    const errors: string[] = [];
    if (sheet.csv && cells.length !== headers.length) errors.push('Column count differs from the header. Check delimiters and quoting.');
    if (!reference || reference.length > 80) errors.push('Reference must have 1–80 characters.');
    if (!name || name.length > 120) errors.push('Name must have 1–120 characters.');
    if (!size) errors.push('Each dimension must convert to 1–1,000,000 whole mm.');
    if (!weightGrams) errors.push('Weight must convert to 1–1,000,000,000 whole grams.');
    if (!quantity) errors.push(`Quantity must be a whole number from 1 to ${inventoryLimit}.`);
    return [{number: index + 2, name, reference, size, weightGrams, quantity, errors, values}];
  });
  if (!rows.length) throw new Error('Add at least one package row below the header.');
  const valid = rows.filter(row => !row.errors.length);
  const packages = valid.reduce((sum, row) => sum + row.quantity!, 0);
  const totalGrams = valid.reduce((sum, row) => sum + row.weightGrams! * row.quantity!, 0);
  const available = Math.max(0, inventoryLimit - existing);
  const limitError = packages > available ? `This project has room for ${available} more objects out of ${inventoryLimit}.` : '';
  const references = new Map<string, number>();
  for (const row of rows) if (row.reference) references.set(row.reference, (references.get(row.reference) ?? 0) + 1);
  return {rows, validCount: valid.length, packages, totalGrams, limitError, references, ready: !limitError && valid.length === rows.length};
}

export function buildImport(preview: ReturnType<typeof previewImport>, existing: number, filename: string, sheetName: string): Box[] {
  if (!preview.ready || existing + preview.packages > inventoryLimit) return [];
  return preview.rows.flatMap(row => {
    const template = itemTemplate({
      name: row.name, sku: row.reference, size: row.size!, weightGrams: row.weightGrams!, quantity: row.quantity!,
      category: 'Cargo', allowedOrientations: orientations, stackable: true, fragile: false,
    });
    return Array.from({length: row.quantity!}, (_, index) => {
      const box = instanceFromTemplate(template);
      return {
        ...box, unplaced: true,
        instanceReference: `Row ${row.number} · ${index + 1}/${row.quantity} · ${box.id}`,
        description: `Imported from ${filename.slice(0, 255)}${sheetName ? ` / ${sheetName.slice(0, 100)}` : ''}, row ${row.number}, package ${index + 1} of ${row.quantity}.`,
      };
    });
  });
}
