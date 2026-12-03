/* Shared temporary outbox; server remains authoritative. */
window.EDUOutbox=({subject,identity,rpc,onState,onStatus})=>{
 let key=null,busy=false,base=null;
 const cache=()=>{try{if(base!==null)sessionStorage.setItem(key,JSON.stringify(base))}catch{}};
 const read=()=>Object.entries(localStorage).filter(([k])=>k.startsWith(key+":")).map(([k,v])=>[k,JSON.parse(v)]).sort((a,b)=>a[1].time-b[1].time);
 const publish=()=>onState(base,read().map(x=>x[1].event));
 async function sync(){
  if(!key||busy)return;busy=true;
  try{
   if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");
   for(const [k,item] of read()){
    if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");
    const response=await rpc(item.event);if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");base=response;localStorage.removeItem(k);cache();
   }
   const response=await rpc();if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");base=response;cache();publish();onStatus("✓ Kunskapsminne aktivt");
  }catch(e){try{if(key!=="edu-outbox:"+subject+":"+await identity()){onState(null,[]);onStatus("Användaren har ändrats – öppna EDU igen");return}publish();onStatus("Offline – "+read().length+" resultat väntar på synkronisering")}catch{onStatus("Lagring eller inloggning otillgänglig")}}
  finally{busy=false}
 }
 return {async init(){const id=await identity();if(!id)return false;key="edu-outbox:"+subject+":"+id;base=JSON.parse(sessionStorage.getItem(key)||"null");await sync();return true},
 enqueue(event){if(!key)return false;try{localStorage.setItem(key+":"+event.p_id,JSON.stringify({time:Date.now(),event}))}catch{onStatus("Resultatet kunde inte sparas lokalt");return false}publish();void sync();return true},sync};
};
window.EDUIdentity=async(db)=>{const {data,error}=await db.auth.getSession();if(error)throw error;return data.session?"user:"+data.session.user.id:null};
window.EDUDemo=(()=>{const p=new URLSearchParams(location.search),token=p.get("demo"),active=p.has("demo");const valid=active&&/^\d{13}\.[a-f0-9]{32}$/.test(token||"")&&Number(token.split(".")[0])>Date.now()&&Number(token.split(".")[0])<=Date.now()+604800000;return {active,valid,async identity(){return valid?"demo:"+token:null},async rpc(subject,args={}){if(!valid||Number(token.split(".")[0])<=Date.now())throw Error("Demolänken har gått ut");const key="edu-demo:"+token+":"+subject;const state=JSON.parse(sessionStorage.getItem(key)||"null")||{seen:[],stats:subject==="geometry"?{"rect:A":{independent:4,supported:1},_progress:{level:1,levelWins:2,wins:5}}:{one:{independent:5,supported:1},two:{independent:2,supported:1}}};if(args.p_id&&!state.seen.includes(args.p_id)){state.seen.push(args.p_id);const p=args.p_payload,m=state.stats[args.p_moment]||(state.stats[args.p_moment]={});m[p.outcome]=(m[p.outcome]||0)+1;const g=state.stats._progress;if(g){g.wins++;if(p.outcome==="independent"&&p.progress_stage===g.level&&g.level<7&&++g.levelWins>=5){g.level++;g.levelWins=0}}sessionStorage.setItem(key,JSON.stringify(state))}return state.stats},home(){const u=new URL("./",location.href);if(active)u.searchParams.set("demo",token);return u.href}}})();
