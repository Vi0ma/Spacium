import {useEffect,useState} from 'react';

export function notify(message:string){
  window.dispatchEvent(new CustomEvent('spacium-feedback',{detail:message}));
}

export function Feedback(){
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let timer:number;
    function show(event:Event){
      setMessage((event as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer=window.setTimeout(()=>setMessage(''),4500);
    }
    window.addEventListener('spacium-feedback',show);
    return ()=>{clearTimeout(timer);window.removeEventListener('spacium-feedback',show)};
  },[]);
  return <div role="status" className="polish-feedback">{message}</div>;
}
