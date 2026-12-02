'use strict';
EDUContent.register(EDUTopicAlgebra);EDUContent.register(EDUTopicGeometry);
const topics=EDUContent.list(),host=document.getElementById('panels'),picker=document.getElementById('stack'),link=document.getElementById('stack-link'),notice=document.getElementById('route-notice');
const selected=new Map(topics.map(t=>[t.id,t.stacks[0].id]));
let mode='compare';const knowledge=EDUKnowledge.create();
function renderTopic(t){const model=EDUContent.resolve(t.id,selected.get(t.id));const temp=document.createElement('div');EDU.shell(temp,model,knowledge);const panel=temp.lastElementChild;panel.dataset.topic=t.id;const old=Array.from(host.children).find(p=>p.dataset.topic===t.id);if(old)old.replaceWith(panel);else host.append(panel)}
function reset(){host.replaceChildren();topics.forEach(renderTopic);show(mode)}
function show(next){mode=next;host.dataset.mode=mode;for(const p of host.children)p.hidden=mode!=='compare'&&p.dataset.topic!==mode;for(const b of document.querySelectorAll('button[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));const t=topics.find(t=>t.id===mode);picker.replaceChildren();picker.hidden=!t;link.hidden=!t;if(t){for(const s of t.stacks){const o=document.createElement('option');o.value=s.id;o.textContent=s.title;picker.append(o)}picker.value=selected.get(t.id);link.href=EDUContent.query(t.id,picker.value)}}
function navigate(next,stack,push=true){const t=topics.find(t=>t.id===next);if(t&&stack&&selected.get(next)!==stack){selected.set(next,stack);renderTopic(t)}show(next);if(push){notice.textContent='';history.pushState(null,'',next==='compare'?location.pathname:EDUContent.query(next,selected.get(next)))}}
function fromURL(){const route=EDUContent.route(location.search);notice.textContent=route.invalid?'Okänd Stack. Visar jämförelse istället.':'';navigate(route.mode,route.stack,false)}
for(const b of document.querySelectorAll('button[data-mode]'))b.onclick=()=>navigate(b.dataset.mode);
picker.onchange=()=>navigate(mode,picker.value);
window.addEventListener('popstate',fromURL);
document.getElementById('reset').onclick=reset;
document.getElementById('mobile').onclick=e=>{const on=document.body.classList.toggle('mobile');e.currentTarget.setAttribute('aria-pressed',String(on))};
reset();fromURL();
const models=topics.map(t=>EDUContent.resolve(t.id,t.stacks[0].id));
const checks=[models[0].questions[0].answer===(20-5)/3,models[0].questions[1].answer===(18-4)/2,models[1].questions[0].answer===8*3,models[1].questions[1].answer===2*(8+3),models.every(m=>m.questions.every(q=>q.lesson.frames.length>0)),host.children.length===topics.length,Array.from(host.children).every(p=>['navigation','question','visual','guidance','response','feedback'].every(n=>p.querySelector('[data-area='+n+']'))),topics.every(t=>t.stacks.every(s=>EDUContent.route(EDUContent.query(t.id,s.id)).stack===s.id))];
document.getElementById('tests').textContent=checks.filter(Boolean).length+' av '+checks.length+' enkla datakontroller godkända. Inte ett fullständigt webbläsartest.';
