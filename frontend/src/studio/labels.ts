export interface LabelCandidate {id:string;x:number;y:number;distance:number;compact:boolean}
export interface LabelPlacement extends LabelCandidate {left:number;top:number;width:number;height:number}
/** Screen-space decluttering: selected first, then nearest, with stable UUID tie breaks. */
export function layoutLabels(candidates:LabelCandidate[],width:number,height:number,selected:string|null):LabelPlacement[] {
  const placed:LabelPlacement[]=[];
  const sorted=[...candidates].sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||a.distance-b.distance||a.id.localeCompare(b.id));
  for(const candidate of sorted){
    const w=candidate.compact?136:176,h=candidate.compact?36:44;
    if(candidate.x<0||candidate.x>width||candidate.y<0||candidate.y>height)continue;
    const left=Math.max(4,Math.min(width-w-4,candidate.x-w/2));
    // Try nearby vertical slots before suppressing a crowded label. Leader lines
    // connect displaced labels to the object's actual projected top face.
    for(const slot of [0,-1,1,-2,2,-3,3]){
      const top=candidate.y-h-8+slot*(h+7);
      if(top<0||top+h>height)continue;
      if(placed.some(p=>left<p.left+p.width+5&&left+w+5>p.left&&top<p.top+p.height+5&&top+h+5>p.top))continue;
      placed.push({...candidate,left,top,width:w,height:h});break;
    }
  }
  return placed;
}
