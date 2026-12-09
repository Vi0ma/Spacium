import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect,vi} from 'vitest';
import input from '../../../../samples/optimization/previews-three-input.json';
import output from '../../../../samples/optimization/previews-three-result.json';
import type {Box,OptimizationPreviewsResponse,Project,Space} from '../../types';
import {buildPreview} from '../optimizationPreviewState';
import {buildComparison} from './comparisonModel';
import {ProposalComparison} from './ProposalComparison';

const response=output as OptimizationPreviewsResponse;
const source={...input,objects:input.objects as Box[],id:'project',name:'Room',version:1,createdAt:'',updatedAt:''} satisfies Project;
const proposals=buildPreview({projectId:'project',organizationId:'org',version:1,requestId:1},source,response).proposals;
const packageBox=source.objects[0];
const control={selectedId:'proposal-1',alternativeBudgetExhausted:false,onSelect:vi.fn(),onClose:vi.fn(),onInspect:vi.fn()};

describe('proposal comparison',()=>{
  it.each([1,2,3])('renders %d plans from the real response with the same frame',count=>{
    const available=proposals.slice(0,count);
    const model=buildComparison(available);
    expect(model.cards).toHaveLength(count);
    expect(model.frame.floor).toBe('0,0 250,0 250,180 0,180');
    const markup=renderToStaticMarkup(<ProposalComparison {...control} proposals={available}/>);
    expect(markup.match(/viewBox="-15 -15 280 210"/g)).toHaveLength(count);
    expect(markup.match(/class="comparison-plan"/g)).toHaveLength(count);
    expect(markup.includes('no distinct alternative')).toBe(count===1);
    expect(markup).toContain('Arrangement indicators');
  });

  it('keeps distinct poses, object colors and equal server metrics',()=>{
    const {cards,rows}=buildComparison(proposals);
    const matches=cards.map(card=>card.layers.get(0)!.find(box=>box.id===source.objects[1].id)!);
    expect(new Set(matches.map(box=>box.points)).size).toBe(3);
    expect(new Set(matches.map(box=>box.color)).size).toBe(1);
    expect(rows.find(row=>row.label==='Gross volume utilization')?.values).toEqual(['13.33%','13.33%','13.33%']);
    expect(rows.find(row=>row.label==='Load used')?.values).toEqual(['0.3 kg','0.3 kg','0.3 kg']);
    expect(rows.find(row=>row.label==='Remaining gross volume')?.values).toEqual(Array(3).fill('0.00156 m³'));
  });

  it('preserves mixed geometry, imported yaw, the concave floor and fixed structure',()=>{
    const vertex=(x:number,z:number)=>({x,z});
    const floor=[vertex(0,0),vertex(500,0),vertex(500,300),vertex(350,300),vertex(350,500),vertex(0,500)];
    const zoneFootprint=[vertex(10,20),vertex(30,20),vertex(30,40),vertex(10,40)];
    const furniture={...packageBox,id:'bed',locked:true,rotationYDegrees:90,position:{x:100,y:0,z:200},
      size:{width:100,height:80,depth:60},geometry:{type:'BOX',width:100,height:80,depth:60},
      furniture:{assetId:'imported',dimensions:{width:100,height:80,depth:60}}} satisfies Box;
    const cylinder={...packageBox,id:'cylinder',geometry:{type:'CYLINDER',radius:20,height:40,segments:16},
      size:{width:40,height:40,depth:40}} satisfies Box;
    const space={size:{width:500,height:200,depth:500},maxWeightGrams:1000,definition:{
      version:1,name:'Concave room',description:'',footprint:floor,wallThickness:10,
      obstacles:[{id:'pier',name:'Pier',description:'',position:{x:50,y:0,z:60},type:'RECTANGULAR_COLUMN',
        geometry:{type:'BOX',width:50,height:100,depth:40},orientation:'ZYX',locked:true}],
      zones:[{id:'keep-clear',name:'Door',description:'',color:'#a86110',type:'NO_PLACEMENT',footprint:zoneFootprint},
        {id:'label',name:'Staging',description:'',color:'#ffffff',type:'VISUAL_ZONE',footprint:zoneFootprint}],
    }} satisfies Space;
    const mixed={...proposals[0],proposed:{...source,scenario:'CUSTOM',space,objects:[furniture,cylinder]}};
    const model=buildComparison([mixed]);
    expect(model.frame.floor).toBe('0,0 500,0 500,300 350,300 350,500 0,500');
    expect(model.frame.obstacles[0].points).toBe('50,60 90,60 90,110 50,110');
    expect(model.frame.zones.map(zone=>zone.id)).toEqual(['keep-clear']);
    const [bed,round]=model.cards[0].layers.get(0)!;
    expect(bed.locked).toBe(true);
    expect(bed.points.split(' ')[0]).toBe('120,280');
    expect(round.points.split(' ')).toHaveLength(64);
    expect(model.rows.some(row=>row.label.includes('furniture proxies'))).toBe(true);
  });

  it('separates vertically stacked objects and omits unplaced objects',()=>{
    const stationary={...packageBox,id:'base',locked:true};
    const raised={...packageBox,id:'above',position:{...packageBox.position,y:40}};
    const unplaced={...packageBox,id:'too-large',unplaced:true};
    const stacked={...proposals[0],proposed:{...source,objects:[stationary,raised,unplaced]}};
    const {cards,levels}=buildComparison([stacked]);
    expect(levels).toEqual([0,40]);
    expect(cards[0].layers.get(0)?.map(box=>box.id)).toEqual(['base']);
    expect(cards[0].layers.get(40)?.map(box=>box.id)).toEqual(['above']);
    const markup=renderToStaticMarkup(<ProposalComparison {...control} proposals={[stacked]}/>);
    expect(markup).toContain('Object base level');
    expect(markup).toContain('data-locked="true"');
    expect(markup).not.toContain('data-comparison-object="above"');
  });

  it('reports unavailable values, estimated room volume and real search flags',()=>{
    const first=proposals[0];
    const incomplete={...first,
      proposed:{...first.proposed,space:{...source.space,definition:{version:1 as const,name:'Room',description:'',wallThickness:10,
        footprint:[{x:0,z:0},{x:250,z:0},{x:250,z:180},{x:0,z:180}],obstacles:[],zones:[]}}},
      result:{...first.result,spaceMetrics:undefined,searchLimited:true,
        metrics:{...first.result.metrics,remainingWeightGrams:NaN}},
    };
    const {rows}=buildComparison([incomplete]);
    expect(rows.find(row=>row.label==='Estimated usable room volume')?.values).toEqual(['Unavailable']);
    expect(rows.find(row=>row.label==='Load remaining')?.values).toEqual(['Unavailable']);
    expect(rows.find(row=>row.label==='Placement search limit')?.values).toEqual(['Reached']);
    const markup=renderToStaticMarkup(<ProposalComparison {...control} proposals={[incomplete]} alternativeBudgetExhausted/>);
    expect(markup).toContain('The shared search budget for alternatives was reached.');
  });
});
