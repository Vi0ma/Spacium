import { scopedKey, useCanEdit } from '../session';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api,useLibrary } from '../api';
import { PageTitle,ErrorState,Loading,SizeFields,NumberField,Empty } from '../components';
import { SpaceDrawing } from '../ui/SpaceDrawing';
import { orientations, type Item } from '../types';
const blank:Item={name:'',sku:'',size:{width:600,height:400,depth:400},weightGrams:12000,quantity:1,category:'Cartons',allowedOrientations:['XYZ'],stackable:true,fragile:false};
export function Library(){
  const canEdit=useCanEdit();const query=useLibrary(),client=useQueryClient(),[show,setShow]=useState(false),[item,setItem]=useState<Item>(structuredClone(blank));
  const [search,setSearch]=useState(''),[category,setCategory]=useState('');
  const categories=[...new Set(query.data?.map(entry=>entry.item.category))].sort();
  const visible=query.data?.filter(({item})=>(!category||item.category===category)&&
    [item.name,item.sku,item.category].some(value=>value.toLowerCase().includes(search.trim().toLowerCase()))) ?? [];
  const mutation=useMutation({mutationFn:()=>api.addItem(item),onSuccess:()=>{client.invalidateQueries({queryKey:scopedKey('library')});setShow(false);setItem(structuredClone(blank));}});
  return <><PageTitle eyebrow="BUILDING BLOCKS" title="Object library" description="Reusable object definitions, ready for your next project." action={canEdit&&<div className="polish-actions"><button className="primary" aria-expanded={show} onClick={()=>setShow(!show)}><Plus size={17}/> Create Basic Object</button><Link className="button" to="/shapes">Create Custom Shape</Link><Link className="button" to="/furniture" state={{importModel:true}}>Import 3D Model</Link></div>}/>{show&&<form className="panel creation object-template-form" onSubmit={e=>{e.preventDefault();mutation.mutate();}}><h2>Create object type</h2>
    {!item.name&&!item.sku&&<div className="polish-actions">Start with
      <button type="button" onClick={()=>setItem({...blank,name:'Shipping carton',sku:'CT-600'})}>Shipping carton</button>
      <button type="button" onClick={()=>setItem({...blank,name:'Glassware',sku:'GL-300',size:{width:300,height:250,depth:300},weightGrams:3200,fragile:true,stackable:false})}>Fragile carton</button>
    </div>}<div className="dimensions">{(['name','sku','category'] as const).map(key=><label className="field" key={key}>{key==='sku'?'SKU / reference':key==='name'?'Name':'Category'}<input required maxLength={key==='name'?120:80} value={item[key]} onChange={e=>setItem({...item,[key]:e.target.value})}/></label>)}</div><SizeFields size={item.size} onChange={size=>setItem({...item,size})}/><div className="dimensions"><NumberField label="Weight" unit="g" max={1e9} value={item.weightGrams} onChange={weightGrams=>setItem({...item,weightGrams})}/><NumberField label="Default quantity" unit="pcs" max={500} value={item.quantity} onChange={quantity=>setItem({...item,quantity})}/></div><fieldset><legend>Allowed orientations (dimension permutations)</legend><div className="checks">{orientations.map(o=><label key={o}><input type="checkbox" checked={item.allowedOrientations.includes(o)} onChange={e=>setItem({...item,allowedOrientations:e.target.checked?[...item.allowedOrientations,o]:item.allowedOrientations.filter(x=>x!==o)})}/>{o}</label>)}</div></fieldset><div className="checks"><label><input type="checkbox" checked={item.stackable} onChange={e=>setItem({...item,stackable:e.target.checked})}/> Stackable</label><label><input type="checkbox" checked={item.fragile} onChange={e=>setItem({...item,fragile:e.target.checked})}/> Fragile</label></div>{mutation.isError&&<ErrorState error={mutation.error}/>}<div className="form-actions"><button type="button" onClick={()=>setShow(false)}>Cancel</button><button className="primary" disabled={mutation.isPending||!item.allowedOrientations.length}>Save object type</button></div></form>}{query.isPending?<Loading/>:query.isError?<ErrorState error={query.error} retry={()=>query.refetch()}/>:<>
    {query.data.length>0&&<div className="object-library-tools">
      <label className="field">Search object types<input type="search" placeholder="Name, SKU or category" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <label className="field">Category<select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{categories.map(value=><option key={value}>{value}</option>)}</select></label>
      <span role="status">{search.trim()||category ? visible.length+' of '+query.data.length+' templates' : query.data.length+(query.data.length===1?' template':' templates')}</span>
    </div>}
    <div className="object-library-register">{visible.map(({id,item:i})=><article className="object-library-row" key={id}>
      <div className="object-library-drawing"><SpaceDrawing compact scenario="TRUCK" space={{size:i.size,maxWeightGrams:i.weightGrams}} objects={[{...i,id,orientation:'XYZ',position:{x:0,y:0,z:0}}]}/></div>
      <div className="object-library-identity"><h2>{i.name}</h2><span>{i.sku} / {i.category}</span></div>
      <dl className="object-library-facts">
        <div><dt>W / H / D</dt><dd>{i.size.width} &times; {i.size.height} &times; {i.size.depth} mm</dd></div>
        <div><dt>Weight / Quantity</dt><dd>{(i.weightGrams/1000).toLocaleString()} kg / {i.quantity} pcs</dd></div>
      </dl>
      <div className="object-library-handling">{i.allowedOrientations.length} {i.allowedOrientations.length===1?'orientation':'orientations'}<br/>{i.stackable?'Stackable':'Non-stackable'}{i.fragile?' / Fragile':''}</div>
    </article>)}</div>
    {!visible.length&&<Empty>{query.data.length?'No object types match your filters.':'No object types yet. Add one to get started.'}</Empty>}
    </>}</>;
}
