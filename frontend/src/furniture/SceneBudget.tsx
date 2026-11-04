import {useEffect,useMemo} from 'react';
import {useQueries,useQuery} from '@tanstack/react-query';
import {scopedKey} from '../session';
import {useEditor} from '../store';
import type {Box} from '../types';
import {furnitureApi} from './api';
import {useRendering,sceneCost,type RenderMode} from './performance';
export function SceneBudget({boxes}:{boxes:Box[]}){
 const mode=useRendering(s=>s.mode),selected=useEditor(s=>s.selected),hidden=useEditor(s=>s.hiddenIds),placed=boxes.filter(b=>b.furniture&&!b.unplaced&&!hidden.includes(b.id)),ids=useMemo(()=>[...new Set(boxes.filter(b=>b.furniture&&!b.unplaced&&!hidden.includes(b.id)).map(b=>b.furniture!.assetId))],[boxes,hidden]),queries=useQueries({queries:ids.map(id=>({queryKey:scopedKey('furniture',id),queryFn:()=>furnitureApi.get(id),staleTime:60000}))}),limits=useQuery({queryKey:scopedKey('furniture-limits'),queryFn:furnitureApi.limits}),map=new Map(queries.filter(q=>q.data).map(q=>[q.data!.id,q.data!]));
 const ready=placed.filter(b=>map.has(b.furniture!.assetId)),assets=ready.map(b=>map.get(b.furniture!.assetId)!),maxTriangles=limits.data?.maxSceneTriangles||2000000,maxMemory=limits.data?.maxSceneMemoryBytes||268435456,maxUnique=limits.data?.maxUniqueModels||24,maxDrawCalls=limits.data?.maxSceneDrawCalls||2000;
 const fits=(list:typeof assets,mode:RenderMode)=>{const c=sceneCost(list,mode);return c.triangles<=maxTriangles&&c.memoryBytes<=maxMemory&&c.uniqueModels<=maxUnique&&c.drawCalls<=maxDrawCalls;};
 let effective=mode;if(!fits(assets,effective)&&effective==='quality')effective='balanced';if(!fits(assets,effective))effective='performance';
 const admitted:string[]=[],active:typeof assets=[];for(const b of [...ready].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected))){const a=map.get(b.furniture!.assetId)!;if(fits([...active,a],effective)){active.push(a);admitted.push(b.id+':'+a.id);}}
 const cost=sceneCost(active,effective),deferred=ready.length-admitted.length,warning=deferred?`${deferred} furniture instances are paused by the rendering budget. Their geometry and placement are retained; select one in Scene Explorer to prioritize it. Reduce detail or scene complexity to display all.`:effective!==mode?'Rendering automatically uses a lighter mode to stay within the scene budget. Physical geometry and saved poses are unchanged.':cost.triangles>maxTriangles*.7||cost.memoryBytes>maxMemory*.7?'Detailed scene approaching its rendering budget. Performance mode reduces mesh, texture and shadow work.':'';
 const key=admitted.join();useEffect(()=>{useRendering.getState().budget(effective,warning,admitted);},[effective,warning,key]);
 return <div className="scene-resource-budget" role="status">{placed.length>0&&<small>{queries.some(q=>q.isError)?'Some furniture metadata is unavailable. Geometry is retained; restore asset access to render it.':map.size<ids.length?'Loading furniture resource metadata...':`${admitted.length}/${placed.length} furniture instances rendered; ${cost.triangles.toLocaleString()} triangles; ${(cost.memoryBytes/1048576).toFixed(1)} MiB shared geometry/texture estimate (not total browser memory)`}</small>}{warning&&<p className="notice">{warning}</p>}</div>;
}
