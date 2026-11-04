/** One active pointer transaction across both views. No project data or tenant snapshots live here. */
let active:(()=>void)|null=null;
export function cancelInteraction(){const cancel=active;active=null;cancel?.();}
export function registerInteraction(cancel:()=>void){cancelInteraction();active=cancel;return()=>{if(active===cancel)active=null;};}
