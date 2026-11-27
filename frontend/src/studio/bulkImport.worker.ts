import readWorkbook from 'read-excel-file/browser';
import {parseCsv, rowLimit, type Sheet} from './bulkImport';

self.onmessage = async ({data: file}: MessageEvent<File>) => {
  if (/\.csv$/i.test(file.name)) {
    try {
      const source = new TextDecoder('utf-8', {fatal: true}).decode(await file.arrayBuffer());
      self.postMessage({sheets: [parseCsv(source)]});
    } catch (error) {
      self.postMessage({error: error instanceof TypeError ? 'Save the CSV as UTF-8 and try again.' : 'The CSV contains malformed quoting or records.'});
    }
    return;
  }
  try {
    const workbook = await readWorkbook(file, {parseNumber: value => value});
    const sheets: Sheet[] = workbook.map(({sheet, data}) => ({name: sheet, rows: data.slice(0, rowLimit + 2)}));
    self.postMessage({sheets});
  } catch {
    self.postMessage({error: 'The XLSX workbook is unreadable. Open it in a spreadsheet editor and save a new .xlsx copy.'});
  }
};
