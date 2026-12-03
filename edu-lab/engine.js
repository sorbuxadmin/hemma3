'use strict';window.EDU=(()=>{const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};const btn=(txt,fn)=>{const b=el('button','',txt);b.type='button';b.onclick=fn;return b};
function lesson(host,model,bank=false){let i=0,x=0,y=0;
const card=el('section','lesson');
host.replaceChildren(card);
if(bank){card.classList.add('formula-lesson');
let start=null;
card.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!e.target.closest('button'))start=e.clientX});
card.addEventListener('pointerup',e=>{if(start!==null&&Math.abs(e.clientX-start)>45)move(e.clientX<start?1:-1);
start=null});
card.addEventListener('pointerleave',()=>{start=null});
card.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();
move(e.key==='ArrowLeft'?-1:1);
focusCurrentDot()}});
}
function appendTerms(node,value){if(Array.isArray(value)){for(const part of value){if(Array.isArray(part))node.append(el('span','term-'+part[1],part[0]));else node.append(document.createTextNode(String(part)))}}else node.textContent=String(value)}function makeFrame(f){const body=el('div','frame');const instruction=el('p','step-instruction');appendTerms(instruction,f.text);body.append(instruction);const workspace=el('div','step-workspace');body.append(workspace);if(f.svg){const v=el('div','visual');v.innerHTML=f.svg;workspace.append(v)}for(const line of f.math||[]){const m=el('div','math');const appendPart=p=>{if(Array.isArray(p)){m.append(el('span','term-'+p[1],p[0]))}else{const frac=el('span','fraction');const n=el('span','numerator'),d=el('span','denominator');appendTerms(n,p.numerator);appendTerms(d,p.denominator);frac.append(n,d);m.append(frac)}};if(line&&line.parts)line.parts.forEach(appendPart);else if(typeof line==='object')appendPart(line);else m.textContent=line;workspace.append(m)}return body}
function focusCurrentDot(){card.querySelector('[aria-current=step]').focus({preventScroll:true})}function draw(){card.replaceChildren();
const h=el('div','lesson-head');
h.append(el('strong','',model.title.toUpperCase()),el('small','','Steg '+(i+1)+' av '+model.frames.length));
const body=el('div','frame-stack');
model.frames.forEach((f,j)=>{const pane=makeFrame(f);
if(j!==i){pane.classList.add('frame-inactive');
pane.setAttribute('aria-hidden','true');
pane.inert=true}body.append(pane)});
const dots=el('div','dots');
model.frames.forEach((_,j)=>{const b=btn(j===i?'●':'○',e=>{i=j;
draw();
if(bank&&e.detail===0)focusCurrentDot()});
b.setAttribute('aria-label','Visa steg '+(j+1));
if(j===i)b.setAttribute('aria-current','step');
dots.append(b)});
const nav=el('div','lesson-nav');
const back=btn('Föregående steg',()=>move(-1));
back.disabled=i===0;
nav.append(back,btn(i===model.frames.length-1?'Visa igen':'Nästa steg',()=>{i=(i+1)%model.frames.length;
draw()}));
card.append(...(bank?[]:[h]),body,dots,...(bank?[]:[nav]))}
function move(d){i=Math.max(0,Math.min(model.frames.length-1,i+d));draw()}card.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});card.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy))move(dx<0?1:-1)},{passive:true});draw()}function formulaBank(bank,onOpen=()=>{}){const dialog=el('dialog'),bankHead=el('div','bank-head'),bankBody=el('div'),tabs=el('div','tabs');const closeFormulas=btn('×',()=>dialog.close());
closeFormulas.setAttribute('aria-label','Stäng Formler');
dialog.tabIndex=-1;dialog.autofocus=true;
bankHead.append(tabs,closeFormulas);
dialog.setAttribute('aria-label','Formler');
let backdropPressed=false;
const isBackdrop=e=>{
  if(e.target!==dialog)return false;
  const {left,right,top,bottom}=dialog.getBoundingClientRect();
  return e.clientX<left||e.clientX>=right||e.clientY<top||e.clientY>=bottom;
};
dialog.addEventListener('pointerdown',e=>{backdropPressed=isBackdrop(e)});
dialog.addEventListener('pointercancel',()=>{backdropPressed=false});
dialog.addEventListener('click',e=>{
  if(isBackdrop(e))dialog.close();
  backdropPressed=false;
});dialog.append(bankHead,bankBody);bank.forEach((m,i)=>{const b=btn(m.label,()=>choose(i));tabs.append(b)});function choose(i){Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));lesson(bankBody,bank[i].model,true)}choose(0);const openFormulas=btn('Formler ⓘ',()=>{
  onOpen();openFormulas.focus({preventScroll:true});
  dialog.showModal();dialog.focus({preventScroll:true});
});
return {dialog,button:openFormulas};}
function shell(host,model,knowledge){let answer='',q=0,solved=0,supported=false;const evidence=outcome=>{const v=model.questions[q];if(knowledge)knowledge.record({topic:model.id,stack:model.stackId,moment:v.moment,question:v.id,outcome})};const root=el('section','subject'),head=el('div','subject-head'),progress=el('div','progress'),count=el('div'),bars=el('div','bars');for(let i=0;i<5;i++)bars.append(el('i'));progress.append(count,bars);const meta=el('small','topic-meta','Testminne av · v'+model.version);head.append(el('strong','',model.title),el('small','','SORBUX EDU SCHOOL'),meta,progress);const body=el('div','content'),top=el('div','top'),select=el('select');model.questions.forEach((v,i)=>{const o=el('option','',v.area);o.value=i;select.append(o)});
const {dialog,button:openFormulas}=formulaBank(model.bank,()=>{supported=true});
top.append(select,openFormulas);
const question=el('h2','question'),expr=el('div','expression'),visual=el('div','visual'),help=el('div'),row=el('div','answer'),out=el('output'),feedback=el('p'),keys=el('div','keypad'),actions=el('div','actions');feedback.setAttribute('aria-live','polite');row.append(out,btn('Visa nästa steg',()=>{supported=true;lesson(help,model.questions[q].lesson)}));function input(k){if(k==='⌫')answer=answer.slice(0,-1);else if(k==='−'){if(!answer)answer='-'}else if(k===','){if(!answer.includes(','))answer+=(answer?'':'0')+','}else if(answer.length<12)answer+=k;refresh()}for(const k of ['1','2','3','4','5','6','7','8','9',model.decimal?',':'−','0','⌫'])keys.append(btn(k,()=>input(k)));const submit=btn('Svara ✓',()=>{if(!answer)return;if(Number(answer.replace(',','.'))===model.questions[q].answer){evidence(supported?'supported':'independent');solved++;next();feedback.textContent='Rätt! Nästa uppgift.'}else{evidence('wrong');supported=true;feedback.textContent='Försök igen.';answer='';refresh()}});actions.append(btn('Hoppa över',()=>{evidence('skipped');next()}),submit);function refresh(){out.textContent=answer||'—';submit.disabled=!answer||answer==='-'||answer.endsWith(',');count.textContent=solved+' lösta · testpass';if(knowledge){const k=knowledge.status(model.id,model.questions[q].moment);meta.textContent=k.level+' · '+k.independent+' självst. / '+k.supported+' med stöd · v'+model.version}}function load(){supported=false;const v=model.questions[q];select.value=q;question.textContent=v.prompt;expr.textContent=v.expression;visual.innerHTML=v.svg||'';visual.hidden=!v.svg;expr.hidden=!v.expression;help.replaceChildren();feedback.textContent='';answer='';refresh()}function next(){q=(q+1)%model.questions.length;load()}select.onchange=()=>{q=Number(select.value);load()};root.tabIndex=0;root.addEventListener('keydown',e=>{if(e.target!==root||dialog.open)return;if(/^[0-9]$/.test(e.key)){input(e.key);e.preventDefault()}else if(e.key==='Backspace'){input('⌫');e.preventDefault()}else if(e.key==='-'&&!model.decimal){input('−');e.preventDefault()}else if((e.key===','||e.key==='.')&&model.decimal){input(',');e.preventDefault()}else if(e.key==='Enter'){submit.click();e.preventDefault()}});const slot=(name,...nodes)=>{const s=el('div','slot slot-'+name);s.dataset.area=name;s.append(...nodes);return s};const visualSlot=slot('visual',expr,visual);body.append(slot('navigation',top),slot('question',question),visualSlot,slot('guidance',help),slot('response',row,keys,actions),slot('feedback',feedback));root.append(head,body,dialog);host.append(root);load()}return{shell,lesson,formulaBank}})();