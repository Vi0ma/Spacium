import {Metric} from '../ui/Guide';
import { Boxes, ChartNoAxesColumn, CircleCheck, Lightbulb, ScanLine, ShieldCheck } from 'lucide-react';
import { ProjectDrawing } from '../ui/SavedLayoutDrawing';
import { scenarioNames } from '../pages/projectSelection';
import { constraints, dimensions, insights, ratio, reasons, type Analysis, type Measurement } from './analysis';

const number = (value: number) => value.toLocaleString('en-US', {maximumFractionDigits: 3});
const percent = (value: number) => number(value) + '%';
const volume = (mm: number) => (mm > 0 && mm < 1e6 ? number(mm / 1000) + ' cm³' : number(mm / 1e9) + ' m³');
const kg = (grams: number) => number(grams / 1000) + ' kg';
const rate = (row: Measurement) => ratio(row.metrics.placedCount, row.size);

function Bar({value}: {value: number}) {
  return <svg aria-hidden="true" width="100%" height="7" className="lab-bar">
    <rect width="100%" height="100%" fill="var(--color-border)" />
    <rect width={Math.min(100, Math.max(0,value))+'%'} height="100%" fill="var(--color-action-primary)" />
  </svg>;
}

function Gauge({label, value, detail}: {label: string; value: number; detail: string}) {
  return <div className="lab-gauge"><div>{label}<strong>{percent(value)}</strong></div>
    <Bar value={value}/><small>{detail}</small></div>;
}

export function BenchResults({rows}: {rows: Measurement[]}) {
  if (!rows.length) return null;
  const peak = Math.max(...rows.map(row => row.executionTimeMs));
  return <section className="lab-panel">
    <h2><ChartNoAxesColumn/>Benchmark results</h2>
    <p>Saved order, locked objects first. Engine timings can vary between runs and exclude network time.</p>
    <div className="lab-pair lab-charts">
      {['Execution time','Placement rate'].map((title,i) => <div key={title}>
        <h3>{title}</h3>
        {rows.map(row => <div className="lab-chart" key={row.size}>
          <span>{row.size} objects</span><Bar value={i ? rate(row) : ratio(row.executionTimeMs, peak)}/>
          <strong>{i ? percent(rate(row)) : number(row.executionTimeMs)+' ms'}</strong>
        </div>)}
      </div>)}
    </div>
    <div className="table-scroll" tabIndex={0}>
      <table aria-label="Benchmark measurements">
        <thead><tr>{['Objects','Placed','Unplaced','Placement','Volume used','Time (ms)','Evaluated candidates','Search limited'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.size}>
          <td>{row.size}</td><td>{row.metrics.placedCount}</td><td>{row.metrics.unplacedCount}</td>
          <td>{percent(rate(row))}</td><td>{percent(row.metrics.utilizationPercent)}</td>
          <td>{number(row.executionTimeMs)}</td><td>{number(row.evaluatedCandidates)}</td><td>{row.searchLimited ? 'Yes' : 'No'}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </section>;
}

export function Results({analysis, report, rows}: {analysis: Analysis; report: boolean; rows: Measurement[]}) {
  const {layout, date, result} = analysis;
  const m = result.metrics;
  const capacity = layout.space.maxWeightGrams;
  const distribution = new Map<string,number>();
  for (const box of layout.objects) {
    const size = dimensions(box.size);
    distribution.set(size, (distribution.get(size) ?? 0) + 1);
  }
  return <article className={report ? 'lab-report' : 'lab-overview'}>
    {report && <header>
      <strong>SPACIUM</strong>
      <h2>Optimization Analysis Report</h2>
      <h3>{layout.name} · {scenarioNames[layout.scenario] ?? layout.scenario}</h3>
      <p>Analysis date · {date.toLocaleString()} · W × H × D · {dimensions(layout.space.size)}</p>
    </header>}
    <dl className="lab-kpis">
      {Object.entries({'Inventory': layout.objects.length, Placed: m.placedCount, Unplaced: m.unplacedCount,
        'Volume used': percent(m.utilizationPercent), 'Execution time': number(result.executionTimeMs)+' ms'}).map(([key,value]) =>
        <div key={key}><dt><Metric label={key}/></dt><dd>{value}</dd></div>)}
    </dl>
    <div className="lab-pair">
      <section className="lab-panel lab-layout">
        <h2><Boxes/>Reference layout</h2>
        <ProjectDrawing project={layout}/>
        <small><ShieldCheck size={16}/>Validation passed · {date.toLocaleTimeString()}</small>
      </section>
      <section className="lab-panel">
        <h2><ScanLine/>Space utilization</h2>
        <Gauge label="Geometric volume" value={m.utilizationPercent} detail={volume(m.usedVolumeMm3)+' occupied · '+volume(m.remainingVolumeMm3)+' theoretical remainder'}/>
        <Gauge label="Inventory placed" value={ratio(m.placedCount,layout.objects.length)} detail={m.placedCount+' placed · '+m.unplacedCount+' unplaced'}/>
        {capacity > 0 && <Gauge label="Weight capacity" value={ratio(m.loadedWeightGrams,capacity)} detail={kg(m.loadedWeightGrams)+' loaded · '+kg(m.remainingWeightGrams)+' remaining'}/>}
        {capacity <= 0 && <p>{kg(m.loadedWeightGrams)} loaded · {kg(m.remainingWeightGrams)} remaining</p>}
      </section>
    </div>
    <div className="lab-pair lab-findings">
      <section className="lab-panel">
        <h2><ScanLine/>Constraint analysis</h2>
        {!result.unplaced.length && <p><CircleCheck size={16}/> All objects placed. No exclusions.</p>}
        {Array.from(constraints(result), ([reason,items]) => <div key={reason} className="lab-reason">
          <h3>{items.length} · {reasons[reason]}</h3>
          <small>{reason}</small>
          {Array.from(new Set(items.map(item => item.explanation)), text => <p key={text}>{text}</p>)}
          <ul>{items.map(({object}) => <li key={object.id}>{object.name} · {dimensions(object.size)} · {kg(object.weightGrams)}</li>)}</ul>
        </div>)}
      </section>
      <section className="lab-panel">
        <h2><Lightbulb/>Optimization insights</h2>
        <ul>{insights(result).map(line => <li key={line}>{line}</li>)}</ul>
      </section>
    </div>
    <section className="lab-panel">
      <h2>Search diagnostics</h2>
      <p>{result.algorithm} · Validation passed</p>
      <dl className="lab-diagnostics">
        {Object.entries({'Evaluated candidates':result.evaluatedCandidates, 'Generated candidates':result.generatedCandidates,
          'Collision checks':result.collisionChecks, 'Search limited':result.searchLimited ? 'Yes' : 'No'}).map(([label,value]) =>
          value != null && <div key={label}><dt><Metric label={label}/></dt><dd>{typeof value === 'number' ? number(value) : value}</dd></div>)}
      </dl>
      <details open={report}><summary>Inventory by size · W × H × D ({distribution.size})</summary>
        <ul>{Array.from(distribution, ([size,n]) => <li key={size}>{size} · {n} {n === 1 ? 'object' : 'objects'}</li>)}</ul>
      </details>
    </section>
    {report && <BenchResults rows={rows}/>}
    <section className="lab-panel">
      <h2>Model limitations</h2>
      <ul>{result.validation.limitations.map(line => <li key={line}>{line}</li>)}</ul>
      {result.spaceMetrics?.approximation && <p>{result.spaceMetrics.approximation}</p>}
    </section>
  </article>;
}
