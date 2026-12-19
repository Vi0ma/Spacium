import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import type {Comparison,ComparisonCard} from './comparisonModel';
import {ComparisonPlan} from './ComparisonPlan';
import './comparison.css';

interface Props {
  title:string;
  description:string;
  comparison:Comparison;
  alternativeBudgetExhausted:boolean;
  onClose:()=>void;
  selectedId?:string;
  showChange?:boolean;
  controls?:ReactNode;
  actions:ReactNode;
  cardLabel?:(card:ComparisonCard)=>ReactNode;
}

/** Shared SVG layout, level selection, indicators and modal lifecycle. */
export function ComparisonDialog({title,description,comparison,alternativeBudgetExhausted,onClose,
  selectedId,showChange,controls,actions,cardLabel}:Props) {
  const dialog=useRef<HTMLDialogElement>(null), titleId=useId();
  const [level,setLevel]=useState(0);
  const {frame,cards,levels,rows,custom,hasFurniture}=comparison;
  const currentLevel=levels.includes(level)?level:0;
  useEffect(()=>{
    const element=dialog.current;
    if (!element) return;
    element.showModal();
    return ()=>element.close();
  },[]);
  return <dialog ref={dialog} className="proposal-comparison" aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();onClose();}}>
    <header className="proposal-comparison-header">
      <div><h2 id={titleId}>{title}</h2><p>{description}</p></div>
      <button autoFocus onClick={onClose}>Back to Studio</button>
    </header>
    <div className="proposal-comparison-body">
    {controls}
    <p className="muted">Top views share a scale and orientation. X runs right and Z runs down. The dashed outline marks a locked object.</p>
    {levels.length>1&&<div className="proposal-comparison-level">
      <label>Object base level <select value={currentLevel} onChange={event=>setLevel(Number(event.target.value))}>
        {levels.map(y=><option key={y} value={y}>{y===0?'Floor (0 mm)':`Y = ${y.toLocaleString('en')} mm`}</option>)}
      </select></label>
      <p className="muted">Only objects based at this height are shown. Inspect the 3D view for complete stacks.</p>
    </div>}
    <fieldset className="proposal-comparison-plans" tabIndex={0}>
      <legend>{cardLabel?'Arrangement selection':'Top view comparison'}</legend>
      <div className="comparison-plan-grid" style={{gridTemplateColumns:`repeat(${cards.length}, minmax(13rem, 1fr))`}}>
        {cards.map(card=>{
          const objects=card.layers.get(currentLevel)??[];
          return <article className="comparison-card" data-selected={card.id===selectedId} data-invalid={card.invalid||undefined} key={card.id}>
            {cardLabel?cardLabel(card):<h3>{card.title}</h3>}
            <ComparisonPlan frame={frame} objects={objects} label={`${card.title} top view`}/>
            <p>{objects.length? `${objects.length} at this level`:'No objects at this level'}</p>
          </article>;
        })}
      </div>
    </fieldset>
    {custom&&<p className="muted">Solid shapes show obstacle projections. Dashed amber areas prohibit placement. Usable room volume is an estimate from the floor plan and height.</p>}
    {hasFurniture&&<p className="muted">Furniture footprints and volumes use calibrated collision proxies.</p>}
    {alternativeBudgetExhausted&&<p className="notice" role="status">The shared search budget for alternatives was reached.</p>}
    <div className="proposal-comparison-metrics" tabIndex={0} role="region" aria-label="Arrangement indicators">
      <table>
        <caption>Arrangement indicators</caption>
        <thead><tr><th scope="col">Indicator</th>{cards.map(card=><th key={card.id} scope="col"
          data-selected={card.id===selectedId}>{card.title}{card.id===selectedId?' · selected':''}</th>)}
        {showChange&&<th scope="col">Change (After − Before)</th>}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>
          {row.values.map((value,index)=><td key={cards[index]?.id??'change'} data-selected={!!selectedId&&cards[index]?.id===selectedId}>{value}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
    </div>
    <footer className="proposal-comparison-actions">{actions}</footer>
  </dialog>;
}
