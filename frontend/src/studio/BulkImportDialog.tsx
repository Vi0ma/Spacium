import { ThemeToggle } from '../ui/theme';
import {useEffect, useRef, useState} from 'react';
import {columns, dimensions, fileLimit, previewImport, rowLimit, weights, type Sheet} from './bulkImport';
import './bulkImport.css';

export function downloadCsvTemplate() {
  const csv = [
    columns.join(','),
    'BOX-001,Small carton,400,300,250,5,10',
    'BOX-002,Medium carton,600,400,350,12,5',
    'BOX-003,Large carton,800,500,450,20,3',
  ].join('\r\n') + '\r\n';
  const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'spacium-import-template.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Props = {
  existing: number;
  onClose: () => void;
  onConfirm: (preview: ReturnType<typeof previewImport>, filename: string, sheetName: string) => boolean;
};

export function BulkImportDialog({existing, onClose, onConfirm}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stopParsing = useRef<(() => void) | undefined>(undefined);
  const confirmed = useRef(false);
  const [filename, setFilename] = useState('');
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [dimension, setDimension] = useState<keyof typeof dimensions>('mm');
  const [weight, setWeight] = useState<keyof typeof weights>('kg');
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState('');
  const sheet = sheets[sheetIndex];
  let preview: ReturnType<typeof previewImport> | undefined;
  let error = fileError;
  if (sheet) {
    try { preview = previewImport(sheet, dimension, weight, existing); }
    catch (e) { error = (e as Error).message; }
  }

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => { stopParsing.current?.(); element.close(); };
  }, []);

  function choose(file: File) {
    stopParsing.current?.();
    setSheets([]);
    setSheetIndex(0);
    setFilename(file.name);
    setFileError('');
    setBusy(false);
    if (!/\.(csv|xlsx)$/i.test(file.name)) return setFileError('Choose a .csv or .xlsx file.');
    if (!file.size) return setFileError('The file is empty.');
    if (file.size > fileLimit) return setFileError('Choose a file up to 2 MiB.');
    const worker = new Worker(new URL('./bulkImport.worker.ts', import.meta.url), {type: 'module'});
    setBusy(true);
    function finish(result: {sheets?: Sheet[]; error?: string}) {
      stopParsing.current?.();
      setSheets(result.sheets ?? []);
      setFileError(result.error ?? '');
      setBusy(false);
    }
    const timeout = window.setTimeout(() => finish({error: 'Reading timed out. Try a smaller spreadsheet.'}), 15000);
    stopParsing.current = () => {
      window.clearTimeout(timeout);
      worker.terminate();
      stopParsing.current = undefined;
    };
    worker.onmessage = ({data}) => finish(data);
    worker.onerror = () => finish({error: 'The file could not be read. Try saving a new copy.'});
    worker.postMessage(file);
  }

  function confirm() {
    if (confirmed.current || !preview?.ready || !sheet) return;
    confirmed.current = true;
    if (onConfirm(preview, filename, sheet.name)) onClose();
    else {
      confirmed.current = false;
      setFileError('The project can no longer accept this batch. Check the inventory and your editing access.');
    }
  }

  return <dialog ref={dialog} className="bulk-import" aria-labelledby="bulk-import-heading"
    onCancel={event => {event.preventDefault(); onClose();}} onKeyDown={event => event.stopPropagation()}>
    <header className="bulk-import-header"><h2 id="bulk-import-heading">Import Excel / CSV</h2><span>.xlsx / .csv</span><ThemeToggle compact/></header>
    <p>Each quantity creates that many independent packages. The weight applies to each package.</p>
    <div className="bulk-import-fields">
      <label className="field">Spreadsheet<input type="file" accept=".csv,.xlsx" onChange={event => {
        const file = event.currentTarget.files?.[0];
        if (file) choose(file);
        event.currentTarget.value = '';
      }}/></label>
      <label className="field">Dimensions<select value={dimension} onChange={event => setDimension(event.target.value as keyof typeof dimensions)}>
        {Object.keys(dimensions).map(unit => <option key={unit}>{unit}</option>)}
      </select></label>
      <label className="field">Weight<select value={weight} onChange={event => setWeight(event.target.value as keyof typeof weights)}>
        {Object.keys(weights).map(unit => <option key={unit}>{unit}</option>)}
      </select></label>
      {sheets.length > 1 && <label className="field">Worksheet<select value={sheetIndex} onChange={event => setSheetIndex(Number(event.target.value))}>
        {sheets.map(({name}, index) => <option key={index} value={index}>{name}</option>)}
      </select></label>}
    </div>
    {filename && <p className="bulk-filename">{filename}{sheets.length === 1 && sheet?.name ? ' · ' + sheet.name : ''}</p>}
    <p className="muted">Up to {rowLimit} rows and 2 MiB. Use a decimal point and omit thousands separators.</p>
    {busy && <p role="status">Reading spreadsheet on this device…</p>}
    {error && <p role="alert" className="bulk-error">{error}</p>}
    {preview && <>
      <div role="status" className="bulk-summary">
        <span><strong>{preview.rows.length}</strong> spreadsheet rows</span>
        <span><strong>{preview.packages}</strong> package instances</span>
        <span><strong>{preview.totalGrams / 1000} kg</strong> total weight</span>
        <span>{preview.validCount} valid / {preview.rows.length - preview.validCount} invalid rows</span>
      </div>
      {preview.limitError && <p role="alert" className="bulk-error">{preview.limitError}</p>}
      {preview.validCount !== preview.rows.length && <p role="alert" className="bulk-error">Import validation failed. Correct every invalid row and select the file again. Counts and weight cover the valid rows.</p>}
      <div className="bulk-table" tabIndex={0} role="region" aria-label="Package preview">
        <table>
          <thead><tr><th scope="col">Row</th><th scope="col">Reference</th><th scope="col">Name</th><th scope="col">W × H × D (mm)</th><th scope="col">Weight each (kg)</th><th scope="col">Quantity</th><th scope="col">Validation</th></tr></thead>
          <tbody>{preview.rows.map(row => <tr key={row.number} className={row.errors.length ? 'bulk-invalid' : undefined}>
            <td>{row.number}</td><td>{row.reference || '—'}</td><td>{row.name || '—'}</td>
            <td>{row.size ? [row.size.width, row.size.height, row.size.depth].join(' × ') : row.values.slice(2, 5).map(String).join(' × ') + ' ' + dimension}</td>
            <td>{row.weightGrams ? row.weightGrams / 1000 : String(row.values[5] ?? '—') + ' ' + weight}</td>
            <td>{row.quantity ?? String(row.values[6] ?? '—')}</td>
            <td>{row.errors.length ? row.errors.join(' ') : (preview.references.get(row.reference) ?? 0) > 1 ? 'Valid · shared SKU' : 'Valid'}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </>}
    <div className="form-actions">
      <button onClick={onClose}>Cancel</button>
      <button className="primary" disabled={busy || !preview?.ready} onClick={confirm}>Confirm import</button>
    </div>
  </dialog>;
}
