import {describe, expect, it} from 'vitest';
import readWorkbook from 'read-excel-file/node';
import {fileURLToPath} from 'node:url';
import {buildImport, columns, parseCsv, previewImport, rowLimit} from './bulkImport';
import {useEditor} from '../store';
import type {Project} from '../types';
import {validate} from '../geometry';

const headers = columns.join(',');
const row = 'BOX-001,Carton,400,300,250,5,10';
const csv = (...rows: string[]) => parseCsv([headers, ...rows].join('\n'));

describe('bulk package import', () => {
  it('parses UTF-8 CSV with BOM, quoted fields, semicolon delimiters and shared SKUs', () => {
    const sheet = parseCsv('\uFEFF' + headers.replaceAll(',', ';') +
      '\r\nBOX-001;"Carton; café";400;300;250;5;10\r\nBOX-001;Second carton;200;200;200;2;5\r\n');
    expect(previewImport(sheet, 'mm', 'kg', 0)).toMatchObject({
      ready: true, validCount: 2, packages: 15, totalGrams: 60000,
      rows: [{name: 'Carton; café'}, {name: 'Second carton'}],
    });
    expect(previewImport(sheet, 'mm', 'kg', 0).references.get('BOX-001')).toBe(2);
  });

  it('reads actual XLSX worksheets and preserves decimal conversions', async () => {
    const workbook = await readWorkbook(fileURLToPath(new URL('../../../samples/bulk-import/container-additions.xlsx', import.meta.url)), {parseNumber: value => value});
    expect(workbook).toHaveLength(2);
    const first = previewImport({name: workbook[0].sheet, rows: workbook[0].data}, 'mm', 'kg', 0);
    expect(first).toMatchObject({ready: true, packages: 3, totalGrams: 8250});
    const metric = previewImport({name: workbook[1].sheet, rows: workbook[1].data}, 'cm', 'g', 0);
    expect(metric).toMatchObject({ready: true, packages: 2, totalGrams: 9000,
      rows: [{size: {width: 325, height: 220, depth: 260}, weightGrams: 4500}]});
    expect(previewImport(csv('X,Carton,0.4,0.3,0.25,0.005,1'), 'm', 'kg', 0).rows[0])
      .toMatchObject({size: {width: 400, height: 300, depth: 250}, weightGrams: 5});
  });

  it('rejects missing or repeated headers, empty files and broken quoting', () => {
    expect(() => previewImport(parseCsv('reference,name\nX,Carton'), 'mm', 'kg', 0)).toThrow('Missing required columns');
    expect(() => previewImport(parseCsv(headers + ',weight\n' + row + ',3'), 'mm', 'kg', 0)).toThrow('only once');
    expect(() => previewImport(parseCsv(''), 'mm', 'kg', 0)).toThrow('empty');
    expect(() => csv('BOX-001,"Unterminated')).toThrow('malformed');
  });

  it.each([
    ['X,Carton,0,300,250,5,1', 'dimension'],
    ['X,Carton,-8,300,250,5,1', 'dimension'],
    ['X,Carton,400.5,300,250,5,1', 'dimension'],
    ['X,Carton,"1,000",300,250,5,1', 'dimension'],
    ['X,Carton,400,300,250,0.0001,1', 'Weight'],
    ['X,Carton,400,300,250,5,0', 'Quantity'],
    ['X,Carton,400,300,250,5,1.5', 'Quantity'],
    ['X,Carton,400,300,250,5,501', 'Quantity'],
    [',Carton,400,300,250,5,1', 'Reference'],
    ['X,,400,300,250,5,1', 'Name'],
    ['X,Carton,400,300,250,1,000,1', 'Column count'],
  ])('rejects an entire batch including %s', (invalid, message) => {
    const preview = previewImport(csv(row, invalid), 'mm', 'kg', 0);
    expect(preview.rows[1].errors.join(' ')).toContain(message);
    expect(preview).toMatchObject({ready: false, validCount: 1});
    expect(buildImport(preview, 0, 'packages.csv', '')).toEqual([]);
  });

  it('reports expanded and existing inventory limits before building instances', () => {
    expect(() => previewImport(csv(...Array<string>(rowLimit + 1).fill(row)), 'mm', 'kg', 0)).toThrow('at most 500 rows');
    expect(previewImport(csv(...Array<string>(51).fill(row)), 'mm', 'kg', 0).ready).toBe(false);
    expect(previewImport(csv(row), 'mm', 'kg', 491).limitError).toContain('9 more');
    const preview = previewImport(csv(row), 'mm', 'kg', 490);
    expect(preview.ready).toBe(true);
    expect(buildImport(preview, 491, 'packages.csv', '')).toEqual([]);
  });

  it('expands independent unplaced BOX instances and restores their exact identities in one redo', () => {
    const project: Project = {id: 'project', name: 'Container', scenario: 'CONTAINER', version: 3,
      createdAt: '', updatedAt: '', space: {size: {width: 500, height: 500, depth: 500}, maxWeightGrams: 10000}, objects: []};
    const editor = useEditor.getState();
    editor.load(project);
    editor.patch({name: 'Unsaved title'});
    const boxes = buildImport(previewImport(csv(row), 'mm', 'kg', 0), 0, 'packages.csv', '');
    expect(boxes).toHaveLength(10);
    expect(new Set(boxes.map(box => box.id)).size).toBe(10);
    expect(boxes[0]).toMatchObject({sku: 'BOX-001', unplaced: true, weightGrams: 5000,
      geometry: {type: 'BOX', width: 400, height: 300, depth: 250}});
    expect(boxes[0].instanceReference).toContain('Row 2');
    expect(boxes[0].description).toContain('packages.csv, row 2');
    expect(validate(project.space, boxes)).toEqual([]);
    editor.patch({objects: boxes});
    editor.undo();
    expect(useEditor.getState().project).toMatchObject({name: 'Unsaved title', objects: [], version: 3});
    editor.redo();
    expect(useEditor.getState().project?.objects).toEqual(boxes);
    editor.clear();
  });
});
