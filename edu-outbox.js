/* Shared temporary outbox; server remains authoritative. */
window.EDUOutbox=({subject,identity,rpc,onState,onStatus})=>{
 let key=null,busy=false,base=null;
 const read=()=>Object.entries(localStorage).filter(([k])=>k.startsWith(key+":")).map(([k,v])=>[k,JSON.parse(v)]).sort((a,b)=>a[1].time-b[1].time);
 const publish=()=>onState(base,read().map(x=>x[1].event));
 async function sync(){
  if(!key||busy)return;busy=true;
  try{
   if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");
   for(const [k,item] of read()){
    if(key!=="edu-outbox:"+subject+":"+await identity())throw Error("Identiteten ändrad");
    base=await rpc(item.event);localStorage.removeItem(k);
   }
   base=await rpc();publish();onStatus("✓ Kunskapsminne aktivt");
  }catch(e){publish();onStatus("Offline – "+read().length+" resultat väntar på synkronisering")}
  finally{busy=false}
 }
 return {async init(){const id=await identity();if(!id)return false;key="edu-outbox:"+subject+":"+id;await sync();return true},
 enqueue(event){if(!key)return false;localStorage.setItem(key+":"+event.p_id,JSON.stringify({time:Date.now(),event}));publish();void sync();return true},sync};
};
window.EDUIdentity=async(db,token)=>{if(token){const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));return "token:"+Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,"0")).join("")}const {data,error}=await db.auth.getSession();if(error)throw error;return data.session?"user:"+data.session.user.id:null};
