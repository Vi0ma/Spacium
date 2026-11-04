import {useEffect,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import type {Box} from '../types';
import {useEditor} from '../store';
import {useTools} from '../studio/editorTools';
import {scopedKey} from '../session';
import {definitionFor} from '../shapes/geometry';
import {FurniturePreview} from './FurnitureVisual';
import {CalibrationFields} from './CalibrationFields';
import {furnitureApi} from './api';
import {templateErrors,type FurnitureTemplate} from './model';
export function FurnitureInspector({box,readOnly}:{box:Box;readOnly:boolean}){
 const asset=useQuery({queryKey:scopedKey('furniture',box.furniture!.assetId),queryFn:()=>furnitureApi.get(box.furniture!.assetId)}),showProxy=useTools(s=>s.showFurnitureProxy);
 const current=():FurnitureTemplate=>({name:box.name,category:asset.data?.template.category||'Other',description:box.description||'',dimensions:box.furniture!.dimensions,proxy:definitionFor(box),weightGrams:box.weightGrams});
 const [draft,setDraft]=useState(current);
 useEffect(()=>{setDraft(current());},[box.id,box.geometry,box.furniture?.dimensions,box.weightGrams]);
 return <section className="furniture-instance-inspector" aria-label="Furniture Inspector"><h4>Furniture Inspector</h4><p>{asset.data?.provider||'Source model'} - {asset.data?.license||'Asset metadata loading'}</p><small>Asset UUID: {box.furniture!.assetId}</small><FurniturePreview bounds={asset.data?.model} url={'/api/furniture/'+box.furniture!.assetId+'/model'} dimensions={draft.dimensions}/><label><input type="checkbox" aria-label="Show collision proxy" checked={showProxy} onChange={e=>useTools.getState().set({showFurnitureProxy:e.target.checked})}/> Show selected collision proxy</label><label className="field">SKU / reference<input value={box.sku} disabled={readOnly} maxLength={80} onChange={e=>useEditor.getState().updateBox(box.id,{sku:e.target.value})}/></label><CalibrationFields value={draft} onChange={setDraft} identity={false} readOnly={readOnly||box.locked}/><button disabled={readOnly||box.locked||!!templateErrors(draft).length} onClick={()=>useEditor.getState().updateBox(box.id,{geometry:draft.proxy,furniture:{assetId:box.furniture!.assetId,dimensions:{...draft.dimensions}},weightGrams:draft.weightGrams,stackable:false,allowedOrientations:['XYZ','ZYX']})}>Apply instance calibration</button><p className="muted">Changes affect only this instance. Existing projects retain their geometry and dimensions when reusable catalog metadata changes.</p></section>;
}
