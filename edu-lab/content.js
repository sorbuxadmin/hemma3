'use strict';
window.EDUContent=(()=>{
 const topics=new Map();
 const validId=id=>typeof id==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
 function register(topic){
  if(!validId(topic.id)||topics.has(topic.id)||!Array.isArray(topic.stacks)||!topic.stacks.length)throw Error('Invalid or duplicate topic');
  const ids=new Set();
  for(const stack of topic.stacks){
   if(!validId(stack.id)||ids.has(stack.id)||!stack.version||!stack.title||!Array.isArray(stack.questions)||!stack.questions.length||!Array.isArray(stack.bank)||!stack.bank.length)throw Error('Invalid or duplicate stack');
   ids.add(stack.id);
   for(const q of stack.questions)if(!validId(q.id)||!validId(q.moment)||!Number.isFinite(q.answer)||!q.lesson?.frames?.length)throw Error('Invalid question');
   for(const b of stack.bank)if(!b.model?.frames?.length)throw Error('Invalid method');
  }
  topics.set(topic.id,topic);
 }
 function list(){return Array.from(topics.values())}
 function resolve(topicId,stackId){const topic=topics.get(topicId),stack=topic?.stacks.find(s=>s.id===stackId);return stack?{id:topic.id,stackId:stack.id,version:stack.version,...(stack.decimal?{decimal:true}:{}),title:topic.title,questions:stack.questions,bank:stack.bank}:null}
 function route(search){const p=new URLSearchParams(search),topic=p.get('topic'),stack=p.get('stack');if(!topic&&!stack)return {mode:'compare'};if(topic&&stack&&resolve(topic,stack))return {mode:topic,stack};return {mode:'compare',invalid:true}}
 function query(topic,stack){if(!resolve(topic,stack))throw Error('Unknown stack');return '?topic='+topic+'&stack='+stack}
 return {register,list,resolve,route,query};
})();
