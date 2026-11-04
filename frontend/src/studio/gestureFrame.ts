/** Coalesce pointer samples into one pose publication per browser frame; release always flushes the last sample. */
export function gestureFrame<T>(apply:(value:T)=>void,request:(cb:FrameRequestCallback)=>number=requestAnimationFrame,cancel:(id:number)=>void=cancelAnimationFrame){
 let frame:number|null=null,pending:T|undefined;
 const flush=()=>{if(frame!==null)cancel(frame);frame=null;const value=pending;pending=undefined;if(value!==undefined)apply(value);};
 return {push:(value:T)=>{pending=value;if(frame===null)frame=request(()=>{frame=null;flush();});},flush,cancel:()=>{if(frame!==null)cancel(frame);frame=null;pending=undefined;}};
}
