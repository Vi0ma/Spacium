import {useEffect,useId,useMemo,useRef,useState} from 'react';
import type {ReconstructedProposal} from '../optimizationPreviewState';
import {buildComparison} from './comparisonModel';
import {ComparisonPlan} from './ComparisonPlan';
import './comparison.css';

interface Props {
  proposals:readonly ReconstructedProposal[];
  selectedId:string;
  alternativeBudgetExhausted:boolean;
  onSelect:(id:string)=>void;
  onClose:()=>void;
  onInspect:()=>void;
}

export function ProposalComparison({proposals,selectedId,alternativeBudgetExhausted,onSelect,onClose,onInspect}:Props) {
  const dialog=useRef<HTMLDialogElement>(null), title=useId(), group=useId();
  const [level,setLevel]=useState(0);
  const {frame,cards,levels,rows,custom,hasFurniture}=useMemo(()=>buildComparison(proposals),[proposals]);
  useEffect(()=>{
    const element=dialog.current;
    if (!element) return;
    element.showModal();
    return ()=>element.close();
  },[]);
  return <dialog ref={dialog} className="proposal-comparison" aria-labelledby={title}
    onCancel={event=>{event.preventDefault();onClose();}}>
    <header className="proposal-comparison-header">
      <div><h2 id={title}>Compare arrangements</h2>
        <p>{cards.length===1?'The search found one arrangement and no distinct alternative.':`${cards.length} arrangements found.`}</p></div>
      <button autoFocus onClick={onClose}>Back to Studio</button>
    </header>
    <p className="muted">Top views share a scale and orientation. X runs right and Z runs down. The dashed dark outline marks a locked object.</p>
    {levels.length>1&&<div className="proposal-comparison-level">
      <label>Object base level <select value={level} onChange={event=>setLevel(Number(event.target.value))}>
        {levels.map(y=><option key={y} value={y}>{y===0?'Floor (0 mm)':`Y = ${y.toLocaleString('en')} mm`}</option>)}
      </select></label>
      <p className="muted">Only objects based at this height are shown. Inspect the 3D view for complete stacks.</p>
    </div>}
    <fieldset className="proposal-comparison-plans" tabIndex={0}>
      <legend>Arrangement selection</legend>
      <div className="comparison-plan-grid" style={{gridTemplateColumns:`repeat(${cards.length}, minmax(13rem, 1fr))`}}>
        {cards.map(card=>{
          const objects=card.layers.get(level)??[];
          return <article className="comparison-card" data-selected={card.id===selectedId} key={card.id}>
            <label><input type="radio" name={group} value={card.id} checked={card.id===selectedId}
              onChange={()=>onSelect(card.id)}/> {card.title}</label>
            <ComparisonPlan frame={frame} objects={objects} label={`${card.title} top view`}/>
            <p>{objects.length? `${objects.length} at this level`:'No objects at this level'}</p>
          </article>;
        })}
      </div>
    </fieldset>
    {custom&&<p className="muted">Grey shapes show obstacle projections. Dashed amber areas prohibit placement. Usable room volume is an estimate from the floor plan and height.</p>}
    {hasFurniture&&<p className="muted">Furniture footprints and volumes use calibrated collision proxies.</p>}
    {alternativeBudgetExhausted&&<p className="notice" role="status">The shared search budget for alternatives was reached.</p>}
    <div className="proposal-comparison-metrics" tabIndex={0} role="region" aria-label="Arrangement indicators">
      <table>
        <caption>Arrangement indicators</caption>
        <thead><tr><th scope="col">Indicator</th>{cards.map(card=><th key={card.id} scope="col"
          data-selected={card.id===selectedId}>{card.title}{card.id===selectedId?' · selected':''}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>
          {row.values.map((value,index)=><td key={cards[index].id} data-selected={cards[index].id===selectedId}>{value}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <footer className="proposal-comparison-actions">
      <button className="primary" onClick={onInspect}>Inspect selected in 3D</button>
    </footer>
  </dialog>;
}
