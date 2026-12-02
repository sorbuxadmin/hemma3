'use strict';
window.EDUKnowledge=(()=>{
 function create(){
  const events=[];
  function record(e){if(!e.topic||!e.stack||!e.moment||!e.question||!['independent','supported','wrong','skipped'].includes(e.outcome))throw Error('Invalid evidence');events.push({...e,at:new Date().toISOString()})}
  function status(topic,moment){const rows=events.filter(e=>e.topic===topic&&e.moment===moment),independent=rows.filter(e=>e.outcome==='independent'),distinct=new Set(independent.map(e=>e.question)).size;return {independent:independent.length,distinct,supported:rows.filter(e=>e.outcome==='supported').length,wrong:rows.filter(e=>e.outcome==='wrong').length,skipped:rows.filter(e=>e.outcome==='skipped').length,level:distinct>=4?'Självständig':distinct>=2?'Tillämpa':'Lära'}}
  return {record,status,events:()=>events.map(e=>({...e}))};
 }
 return {create};
})();
