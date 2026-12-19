import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useMutation,useQuery} from '@tanstack/react-query';
import {Send} from 'lucide-react';
import {HttpError,request} from '../http';
import {useSession} from '../session';
import {Empty,ErrorState,Loading,PageTitle} from '../components';
import './chat.css';

const endpoint='/organizations/current/chat/messages';
type Message={id:string; authorId:string; authorName:string; content:string; createdAt:string};
type History={messages:Message[]; hasOlder:boolean};

export function TeamChat(){
  const session=useSession(s=>s.session);
  const org=session?.organizations.find(o=>o.id===session.activeOrganizationId);
  if(!org||!session)return <Empty>Select an organization to chat.</Empty>;
  return <Room key={org.id+session.userId} org={org.id} name={org.name} user={session.userId}/>;
}

// Replace the overlapping tail in server order. After a long absence, restart
// at the newest page rather than joining disjoint ranges across a hidden gap.
export function refreshHistory(previous:History|undefined,recent:History){
  if(!previous||!recent.hasOlder)return recent;
  const start=previous.messages.findIndex(m=>m.id===recent.messages[0]?.id);
  return start<0?recent:{...previous,messages:[...previous.messages.slice(0,start),...recent.messages]};
}

function Room({org,name,user}:{org:string;name:string;user:string}){
  const switching=useSession(s=>s.switching);
  const [text,setText]=useState('');
  const [history,setHistory]=useState<History>();
  const log=useRef<HTMLDivElement>(null);
  const follow=useRef(true);
  const previousHeight=useRef(0);
  const sending=useRef(false);
  const [cooldown,setCooldown]=useState(false);
  useEffect(()=>{
    if(!cooldown)return;
    const timer=window.setTimeout(()=>setCooldown(false),1000);
    return ()=>clearTimeout(timer);
  },[cooldown]);
  const latest=useQuery({
    queryKey:['organization',org,'chat',user],queryFn:()=>request<History>(endpoint),
    enabled:!switching,refetchInterval:8000,refetchIntervalInBackground:false,
    networkMode:'always',retry:false,gcTime:0,staleTime:0
  });
  const older=useMutation({
    mutationFn:(before:string)=>request<History>(endpoint+'?before='+before),
    retry:false,networkMode:'always',
    onSuccess:(page,before)=>{
      if(log.current)previousHeight.current=log.current.scrollHeight;
      setHistory(current=>current?.messages[0]?.id===before?
        {...page,messages:[...page.messages,...current.messages]}:current);
    }
  });
  const send=useMutation({
    mutationFn:(content:string)=>request<Message>(endpoint,'POST',{content}),
    retry:false,networkMode:'always',
    onSuccess:()=>{
      setCooldown(true);
      setText('');
      follow.current=true;
      void latest.refetch();
    },
    onSettled:()=>{sending.current=false}
  });
  useLayoutEffect(()=>{
    const data=latest.data;
    if(data)setHistory(current=>refreshHistory(current,data));
  },[latest.data]);
  useLayoutEffect(()=>{
    const node=log.current;
    if(!node)return;
    if(previousHeight.current)node.scrollTop+=node.scrollHeight-previousHeight.current;
    else if(follow.current)node.scrollTop=node.scrollHeight;
    previousHeight.current=0;
  },[history]);
  const denied=[latest.error,send.error,older.error].some(e=>e instanceof HttpError&&e.status===403);
  const messages=history?.messages??[];
  return <section className="team-chat">
    <PageTitle eyebrow="" title="Team Chat" description={name+' · Organization discussion'}/>
    {latest.isPending?<Loading/>:denied?<Empty>Chat access unavailable. Check your organization membership or sign in again.</Empty>:<>
      {latest.error&&<ErrorState title="Could not refresh chat" error={latest.error} retry={()=>void latest.refetch()}/>}
      {history&&<div className="chat-room">
        <div className="chat-history" role="log" aria-label="Organization messages" tabIndex={0} ref={log}
          onScroll={e=>{const el=e.currentTarget;follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<60}}>
          {history.hasOlder&&<button disabled={older.isPending} onClick={()=>older.mutate(messages[0].id)}>
            {older.isPending?'Loading...':'Load older messages'}
          </button>}
          {older.error&&<ErrorState error={older.error}/>}
          {!messages.length&&<Empty>No messages yet. Start the discussion with your team.</Empty>}
          {messages.map(m=><article className="chat-bubble" data-own={m.authorId===user} key={m.id}>
            <header><strong>{m.authorName}</strong><time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleString()}</time></header>
            <p dir="auto">{m.content}</p>
          </article>)}
        </div>
        {send.error&&<ErrorState title="Could not confirm delivery" error={send.error}/>}
        <form onSubmit={e=>{
          e.preventDefault();
          if(sending.current||cooldown||!text.trim()||switching||latest.isError)return;
          sending.current=true;
          send.mutate(text.trim());
        }}>
          <label className="field">Message
            <textarea rows={2} maxLength={2000} placeholder="Write to your team" value={text} readOnly={send.isPending}
              onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.nativeEvent.isComposing)e.currentTarget.form?.requestSubmit()}}
              onChange={e=>setText(e.target.value)}/>
            <small>Ctrl or ⌘ + Enter to send · {text.length}/2000</small>
          </label>
          <button className="primary" disabled={cooldown||!text.trim()||switching||send.isPending||latest.isError}>
            <Send size={16}/>{send.isPending?'Sending...':'Send'}
          </button>
        </form>
      </div>}
    </>}
  </section>;
}
