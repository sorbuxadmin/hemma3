'use strict';
window.EDULiveBank=(()=>{
const frame=(text,...math)=>({text,math});
function mount(dialog,groups){
 const host=document.createElement('div');host.className='edu-bank-lessons';
 const nav=document.createElement('div');nav.className='edu-bank-nav';
 const select=document.createElement('select');select.setAttribute('aria-label','Formelområde');
 const rule=document.createElement('select');rule.setAttribute('aria-label','Formel');
 const body=document.createElement('div');nav.append(select,rule);host.append(nav,body);
 groups.forEach((g,i)=>select.add(new Option(g.label,i)));
 function draw(){const g=groups[Number(select.value)],m=g.models[Number(rule.value)];EDU.lesson(body,m,true)}
 function choose(){rule.replaceChildren();groups[Number(select.value)].models.forEach((m,i)=>rule.add(new Option(m.title,i)));draw()}
 select.onchange=choose;rule.onchange=draw;choose();
 dialog.querySelector('.bank-top').after(host);
}
const geo=[
['Kvadrat','Area','Identifiera sidan s.','A = s × s','A = s²'],
['Kvadrat','Omkrets','Alla fyra sidor är lika långa.','O = s + s + s + s','O = 4 × s'],
['Rektangel','Area','Identifiera bas och vinkelrät höjd.','A = b × h'],
['Rektangel','Omkrets','Addera de fyra sidorna.','O = b + h + b + h','O = 2b + 2h','O = 2 × (b + h)'],
['Rätvinklig triangel','Area','Två lika trianglar bildar en rektangel.','2A = b × h','A = b × h / 2'],
['Rätvinklig triangel','Omkrets','Beräkna hypotenusan med Pythagoras sats.','c² = b² + h²','c = √(b² + h²)','O = b + h + c'],
['Parallellogram','Area','Flytta sidotriangeln till motsatt sida.','A = b × h'],
['Trapets','Area','Två lika trapetser bildar en parallellogram.','2A = (a + b) × h','A = (a + b) × h / 2'],
['Cirkel','Area','Radien går från centrum till kanten.','A = π × r × r','A = π × r²'],
['Cirkel','Omkrets','Diametern är två radier.','d = 2r','O = π × d','O = 2 × π × r'],
['Kub','Volym','Basytan är en kvadrat.','B = s²','V = B × s','V = s³'],
['Kub','Begränsningsarea','Sex lika stora kvadrater bildar utsidan.','A = s² + s² + s² + s² + s² + s²','A = 6 × s²'],
['Rätblock','Volym','Beräkna basytan.','B = l × b','V = B × h','V = l × b × h'],
['Rätblock','Begränsningsarea','Tre par lika stora rektanglar.','A = lb + lb + lh + lh + bh + bh','A = 2 × (lb + lh + bh)'],
['Triangulärt prisma','Volym','Basytan är en triangel med höjd t.','B = b × t / 2','V = B × h','V = b × t / 2 × h'],
['Cylinder','Volym','Basytan är en cirkel.','B = π × r²','V = B × h','V = π × r² × h'],
['Cylinder','Begränsningsarea','Två cirklar och en utrullad rektangel.','B = πr²','M = 2πr × h','A = 2πr² + 2πrh'],
['Pyramid (kvadratisk bas)','Volym','En tredjedel av ett prisma med samma bas och höjd.','B = s²','V = B × h / 3','V = s² × h / 3'],
['Tetraeder (triangulär bas)','Volym','Basytan är en triangel.','B = b × t / 2','V = B × h / 3','V = b × t × h / 6'],
['Kon','Volym','En tredjedel av en cylinder med samma bas och höjd.','B = πr²','V = B × h / 3','V = π × r² × h / 3'],
['Klot','Volym','Använd klotets radie r.','r³ = r × r × r','V = 4 × π × r³ / 3'],
['Klot','Begränsningsarea','Klotets yta är fyra gånger en storcirkels area.','B = πr²','A = 4 × B','A = 4 × π × r²']
];
function geometry(data,visual){const lab=window.EDUTopicGeometry.stacks[0].bank;const special={'Rektangel:Area':lab[1].model,'Rektangel:Omkrets':lab[0].model,'Kub:Volym':lab[3].model,'Kub:Begränsningsarea':lab[2].model,'Trapets:Area':lab[4].model};return data.map(d=>({label:d[0],models:d[2].map(m=>{const key=d[0]+':'+m[0];const row=geo.find(x=>x[0]===d[0]&&x[1]===m[0]);if(!row)throw Error('Missing lesson '+key);return special[key]?{...special[key],title:m[0]}:{title:m[0],frames:row.slice(3).map((line,i)=>({...frame(i===0?row[2]:'Fortsätt med nästa mellanled.',line),svg:visual(d[1])}))}})}))}
const explanations=["Multiplicera samma faktor två gånger.","Skriv produkten utan multiplikationstecken.","Samla två likadana termer.","Olika variabler kan inte samlas.","Koefficienten ett skrivs normalt inte.","Noll gånger ett tal är noll.","En term minus sig själv är noll.","Samla tre likadana termer.","Addera koefficienterna 3 och 2.","Subtrahera koefficienterna 3 och 5.","Två positiva faktorer ger positiv produkt.","En negativ faktor ger negativ produkt.","En negativ faktor ger negativ produkt.","Två negativa faktorer ger positiv produkt.","Multiplicera båda termerna med −1.","Multiplicera båda termerna med −1.","Multiplicera a med varje term.","Multiplicera a med varje term.","Multiplicera −a med varje term.","Multiplicera −a med varje term.","Distribuera a över summan.","Multiplicera varje term i första parentesen med varje term i andra.","Skriv kvadraten som två faktorer.","Skriv kvadraten som två faktorer.","Multiplicera parenteserna; blandtermerna tar ut varandra.","Bryt ut den gemensamma faktorn a.","Bryt ut a ur båda termerna.","Använd konjugatregeln baklänges.","Identifiera kvadraten av en summa.","Identifiera kvadraten av en differens.","Addera exponenterna vid samma bas.","Multiplicera exponenterna.","Kvadrera båda faktorerna.","Subtrahera exponenterna; basen får inte vara noll.","Dividera ett tal med sig självt, utom noll.","Förkorta den gemensamma faktorn a, som inte får vara noll.","En nollte potens är ett för en bas som inte är noll.","Subtrahera a från båda sidor.","Addera a till båda sidor.","Dividera båda sidor med a, som inte får vara noll.","Multiplicera båda sidor med a, som inte får vara noll.","Subtrahera b och dividera därefter med a."];
function algebra(bank){let index=0;const groups=[];let group;for(const node of bank.children){if(node.tagName==='H3'){group={label:node.textContent,models:[]};groups.push(group)}else if(node.classList.contains('rule')){const raw=node.textContent;const parts=raw.split(/\s+(?:⇒|=)\s+/);const i=index++;const frames=[frame('Utgå från uttrycket.',parts[0]),...parts.slice(1).map((p,j)=>frame(j===0?explanations[i]:'Förenkla nästa mellanled.',parts.slice(0,j+2).join(raw.includes('⇒')?' ⇒ ':' = ')))];group.models.push({title:raw,frames})}}if(index!==explanations.length)throw Error('Algebra coverage mismatch');return groups.filter(g=>g.models.length)}
return {mount,geometry,algebra,frame};
})();
