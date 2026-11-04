export type FullscreenMode='off'|'pending'|'native'|'fallback';
export interface FullscreenDocument extends EventTarget {readonly fullscreenElement:Element|null;exitFullscreen?:()=>Promise<void>}
export interface FullscreenTarget {requestFullscreen?:(options?:FullscreenOptions)=>Promise<void>}
/** Owns only the browser lifecycle. It never reads or writes project/editor state. */
export class FullscreenSession {
 private mode:FullscreenMode='off';private generation=0;private disposed=false;private cancelled=false;
 constructor(private target:FullscreenTarget,private doc:FullscreenDocument,private changed:(mode:FullscreenMode)=>void){doc.addEventListener('fullscreenchange',this.sync);doc.addEventListener('fullscreenerror',this.failed);}
 private set(mode:FullscreenMode){if(this.disposed||mode===this.mode)return;this.mode=mode;this.changed(mode);}
 private ownsScreen=()=>this.doc.fullscreenElement===(this.target as unknown as Element);
 private sync=()=>{if(this.ownsScreen()){if(this.cancelled){void this.doc.exitFullscreen?.().catch(()=>{});return;}this.set('native');}else if(this.mode==='native')this.set('off');};
 private failed=()=>{if(this.mode==='pending')this.set('fallback');};
 async enter(){if(this.disposed||this.mode!=='off')return;this.cancelled=false;const generation=++this.generation;this.set('pending');
  if(!this.target.requestFullscreen){this.set('fallback');return;}
  try{await this.target.requestFullscreen({navigationUI:'hide'});if(this.disposed||generation!==this.generation){if(this.ownsScreen())void this.doc.exitFullscreen?.().catch(()=>{});return;}this.set(this.ownsScreen()?'native':'fallback');}
  catch{if(!this.disposed&&generation===this.generation)this.set('fallback');}
 }
 async exit(){this.cancelled=true;++this.generation;if(this.ownsScreen()&&this.doc.exitFullscreen){try{await this.doc.exitFullscreen();}catch{return;}}this.set('off');}
 dispose(){this.disposed=true;this.cancelled=true;++this.generation;this.doc.removeEventListener('fullscreenchange',this.sync);this.doc.removeEventListener('fullscreenerror',this.failed);if(this.ownsScreen())void this.doc.exitFullscreen?.().catch(()=>{});}
}
