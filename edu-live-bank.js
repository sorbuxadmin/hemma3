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
const examples=[["a = 3","3 × 3 = 9"],["a = 3, b = 4","3 × 4 = 12"],["a = 4","4 + 4 = 8"],["a = 3, b = 5","3 + 5 = 8"],["a = 7","1 × 7 = 7"],["a = 7","0 × 7 = 0"],["a = 7","7 − 7 = 0"],["a = 4","4 + 4 + 4 = 12"],["a = 4","12 + 8 = 20"],["a = 4","12 − 20 = −8"],["a = 2, b = 3","2 × 3 = 6"],["a = 2, b = 3","−2 × 3 = −6"],["a = 2, b = 3","2 × (−3) = −6"],["a = 2, b = 3","−2 × (−3) = 6"],["a = 2, b = 3","−(2 + 3) = −2 − 3 = −5"],["a = 2, b = 3","−(2 − 3) = −2 + 3 = 1"],["a = 2, b = 3","2(2 + 3) = 4 + 6 = 10"],["a = 2, b = 3","2(2 − 3) = 4 − 6 = −2"],["a = 2, b = 3","−2(2 + 3) = −4 − 6 = −10"],["a = 2, b = 3","−2(2 − 3) = −4 + 6 = 2"],["a = 2, b = 3, c = 4","2(3 + 4) = 6 + 8 = 14"],["a = 2, b = 3, c = 4, d = 5","(2 + 3)(4 + 5) = 8 + 10 + 12 + 15 = 45"],["a = 3, b = 2","(3 + 2)² = 9 + 12 + 4 = 25"],["a = 3, b = 2","(3 − 2)² = 9 − 12 + 4 = 1"],["a = 3, b = 2","(3 − 2)(3 + 2) = 9 − 4 = 5"],["a = 2, b = 3, c = 4","6 + 8 = 2(3 + 4) = 14"],["a = 2, b = 3","4 + 6 = 2(2 + 3) = 10"],["a = 3, b = 2","9 − 4 = (3 − 2)(3 + 2) = 5"],["a = 3, b = 2","9 + 12 + 4 = (3 + 2)² = 25"],["a = 3, b = 2","9 − 12 + 4 = (3 − 2)² = 1"],["a = 2, m = 3, n = 2","2³ × 2² = 2⁵ = 32"],["a = 2, m = 3, n = 2","(2³)² = 2⁶ = 64"],["a = 2, b = 3","(2 × 3)² = 4 × 9 = 36"],["a = 2, m = 3, n = 2","2³ / 2² = 2¹ = 2"],["a = 5","5 / 5 = 1"],["a = 2, b = 3","(2 × 3) / 2 = 3"],["a = 5","5⁰ = 1"],["a = 3, b = 8","x + 3 = 8","x + 3 − 3 = 8 − 3","x = 5"],["a = 3, b = 8","x − 3 = 8","x − 3 + 3 = 8 + 3","x = 11"],["a = 3, b = 12","3x = 12","3x / 3 = 12 / 3","x = 4"],["a = 3, b = 4","x / 3 = 4","(x / 3) × 3 = 4 × 3","x = 12"],["a = 2, b = 3, c = 11","2x + 3 = 11","2x + 3 − 3 = 11 − 3","2x = 8","2x / 2 = 8 / 2","x = 4"]];
const geoExamples=[["s = 4 cm","A = 4 × 4","A = 16 cm²"],["s = 4 cm","O = 4 × 4","O = 16 cm"],["b = 8 cm, h = 3 cm","A = 8 × 3","A = 24 cm²"],["b = 8 cm, h = 3 cm","O = 2 × (8 + 3)","O = 22 cm"],["b = 6 cm, h = 4 cm","A = 6 × 4 / 2","A = 12 cm²"],["b = 3 cm, h = 4 cm","c = √(9 + 16) = 5 cm","O = 3 + 4 + 5 = 12 cm"],["b = 6 cm, h = 4 cm","A = 6 × 4","A = 24 cm²"],["a = 4 cm, b = 6 cm, h = 3 cm","A = (4 + 6) × 3 / 2","A = 15 cm²"],["r = 3 cm","A ≈ 3,14 × 9","A ≈ 28,26 cm²"],["r = 3 cm","O ≈ 2 × 3,14 × 3","O ≈ 18,84 cm"],["s = 3 cm","V = 9 × 3","V = 27 cm³"],["s = 3 cm","A = 6 × 9","A = 54 cm²"],["l = 4 cm, b = 3 cm, h = 2 cm","B = 4 × 3 = 12 cm²","V = 12 × 2 = 24 cm³"],["l = 4 cm, b = 3 cm, h = 2 cm","A = 2 × (12 + 8 + 6)","A = 52 cm²"],["b = 6 cm, t = 4 cm, h = 5 cm","B = 6 × 4 / 2 = 12 cm²","V = 12 × 5 = 60 cm³"],["r = 2 cm, h = 5 cm","B ≈ 3,14 × 4 = 12,56 cm²","V ≈ 12,56 × 5 = 62,8 cm³"],["r = 2 cm, h = 5 cm","A ≈ 2 × 3,14 × 4 + 2 × 3,14 × 2 × 5","A ≈ 87,92 cm²"],["s = 3 cm, h = 6 cm","B = 9 cm²","V = 9 × 6 / 3 = 18 cm³"],["b = 6 cm, t = 4 cm, h = 3 cm","B = 12 cm²","V = 12 × 3 / 3 = 12 cm³"],["r = 3 cm, h = 6 cm","B ≈ 28,26 cm²","V ≈ 28,26 × 6 / 3 = 56,52 cm³"],["r = 3 cm","V ≈ 4 × 3,14 × 27 / 3","V ≈ 113,04 cm³"],["r = 3 cm","A ≈ 4 × 3,14 × 9","A ≈ 113,04 cm²"]];
const colored=line=>({parts:Array.from(line.matchAll(/[a-zA-Zπ]+|[+−×/⇒=≈]|[^a-zA-Zπ+−×/⇒=≈]+/g),m=>[m[0],/^[a-zA-Zπ]+$/.test(m[0])?'variable':/^[+−×/⇒=≈]$/.test(m[0])?'operation':'plain'])});
const exampleFrames=lines=>lines.flatMap((line,i)=>{const parts=i===0||line.includes('≈')?[line]:line.split(' = ');return parts.length<3?[frame(i===0?'Exempel: använd dessa värden.':i===lines.length-1?'Kontrollera resultatet.':'Sätt in värdena och beräkna.',colored(line))]:parts.slice(1).map((p,j)=>frame(j===0?'Sätt in värdena.':'Beräkna nästa mellanled.',colored(parts[0]+' = '+p))) });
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
function algebraDiagram(terms,step,label){return '<svg viewBox="0 0 320 100" role="img" aria-label="'+label+'">'+terms.map((v,i)=>{const w=280/terms.length,x=20+i*w;return '<g class="'+(step?'edu-reveal':'')+'" style="--delay:'+i*.15+'s"><rect x="'+x+'" y="25" width="'+(w-4)+'" height="50" rx="4" fill="'+(v.startsWith('−')?'#f0c98e':'#b9ddc9')+'" stroke="#356b57"/><text x="'+(x+(w-4)/2)+'" y="55" text-anchor="middle" font-size="17">'+v+'</text></g>'}).join('')+'</svg>'}
function algebraVisual(i,line,step){
 const V=window.EDUVisual;
 if(i>=37){const eq=line.split(' = ');if(eq.length===2&&eq.every(x=>x.length<=18))return V.balance(eq[0],eq[1],'')}
 if(i===22||i===28)return V.square(step>0);
 if(i===23||i===29)return algebraDiagram(['a²','−ab','−ab','b²'],step,'Kvadrera differensen');
 if(i===24||i===27)return algebraDiagram(['a²','−b²'],step,'Konjugatregeln');
 if(i>=16&&i<=21)return algebraDiagram(i===21?['ac','ad','bc','bd']:i===17?['a²','−ab']:i===18?['−a²','−ab']:i===19?['−a²','ab']:i===20?['ab','ac']:['a²','ab'],step,'Multiplicera varje term');
 if(i===25||i===26)return algebraDiagram(i===25?['ab','ac']:['a²','ab'],step,'Gemensam faktor a');
 if(i===2||i===7||i===8||i===9){const counts={2:[1,1],7:[1,1,1],8:[3,2],9:[3,-5]}[i];let x=22;const tiles=counts.map((n,k)=>Array.from({length:Math.abs(n)},(_,j)=>{const xx=x;x+=30;return '<g class="edu-reveal" style="--delay:'+((j+k)*.12)+'s"><rect x="'+xx+'" y="48" width="26" height="42" rx="4" fill="'+(n<0?'#f0c98e':'#b9ddc9')+'" stroke="#356b57"/><text x="'+(xx+13)+'" y="74" text-anchor="middle" font-size="15">'+(n<0?'−a':'a')+'</text></g>'}).join('')).join('');return '<svg viewBox="0 0 320 115" role="img" aria-label="Algebrabrickor, positiva och negativa termer">'+tiles+'</svg>'}
 return '';
}
function solidVisual(shape,mode,step){
 const base='#b9ddc9',side='#dcebe3',stroke='#356b57',height='#a65a12';
 const p=(d,fill=side,cls='')=>'<path class="'+cls+'" d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2" stroke-linejoin="round"/>';
 const t=(x,y,v)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="15" fill="#183c32">'+v+'</text>';
 const h=(x,y,z)=>'<path d="M'+x+' '+y+' V'+z+'" stroke="'+height+'" stroke-width="2" stroke-dasharray="5 4"/>'+t(x+12,(y+z)/2,'h');
 const e=(x,y,rx,ry,fill=base)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2"/>';
 let b='';
 if(shape==='box'){
 if(mode==='Begränsningsarea'&&step>0){b=[[20,65,75,45,'lh'],[95,65,35,45,'bh'],[130,65,75,45,'lh'],[205,65,35,45,'bh'],[20,30,75,35,'lb'],[20,110,75,35,'lb']].map(([x,y,w,z,l],i)=>'<g class="edu-reveal" style="--delay:'+i*.12+'s"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+z+'" fill="'+base+'" stroke="'+stroke+'"/>'+t(x+w/2,y+z/2+5,l)+'</g>').join('')}
 else b=p('M65 145 L110 115 H255 L210 145 Z',base)+p('M65 145 V55 H210 V145 Z',step?side:'none',step?'edu-reveal':'')+p('M210 145 L255 115 V25 L210 55 Z',step?side:'none')+p('M65 55 L110 25 H255 L210 55 Z',step?side:'none')+t(140,165,'l')+t(250,145,'b')+t(50,100,'h');
 }else if(shape==='prism'){b=p('M55 140 L145 140 L55 65 Z',base)+p('M55 65 L180 25 L270 100 L145 140 Z',step?side:'none',step?'edu-reveal':'')+p('M55 140 L180 100 L270 100 L145 140 Z','none')+p('M180 25 V100 H270 Z',step?base:'none')+t(100,160,'b')+t(40,105,'t')+t(220,45,'h')}
 else if(shape==='cyl'){
 if(mode==='Begränsningsarea'&&step>0)b=e(50,40,28,28)+e(50,130,28,28)+'<rect class="edu-reveal" x="100" y="35" width="190" height="100" fill="'+side+'" stroke="'+stroke+'"/>'+t(195,155,'2πr')+t(305,85,'h')+t(50,45,'πr²')+t(50,135,'πr²');
 else b=e(160,140,75,22)+p('M85 140 V35 A75 22 0 0 1 235 35 V140 A75 22 0 0 1 85 140 Z',step?side:'none',step?'edu-reveal':'')+e(160,35,75,22,step?base:'none')+h(250,35,140)+p('M160 35 H235','none')+t(195,28,'r');
 }else if(shape==='pyr'||shape==='tet'){const tri=shape==='tet';b=p(tri?'M55 140 L260 140 L115 95 Z':'M55 140 L210 140 L265 95 L110 95 Z',base)+p('M55 140 L160 15 L210 140 Z',step?side:'none',step?'edu-reveal':'')+p(tri?'M160 15 L260 140 L115 95 Z':'M160 15 L265 95 L210 140 Z',step?side:'none')+h(160,15,120)+t(130,160,tri?'b':'s')+t(95,115,tri?'t':'s')}
 else if(shape==='cone'){b=e(160,140,75,22)+p('M85 140 L160 15 L235 140 A75 22 0 0 1 85 140 Z',step?side:'none',step?'edu-reveal':'')+h(160,15,140)+p('M160 140 H235','none')+t(198,132,'r')}
 else if(shape==='ball'){b='<circle cx="160" cy="85" r="65" fill="'+(step?side:'none')+'" stroke="'+stroke+'" stroke-width="2"/>'+e(160,85,65,20,base)+p('M160 85 H225','none')+t(195,78,'r');if(mode==='Begränsningsarea'&&step>0)b=[0,1,2,3].map((n)=>'<g class="edu-reveal" style="--delay:'+n*.15+'s">'+e(45+n*76,85,33,33)+t(45+n*76,90,'πr²')+'</g>').join('')}
 return b?'<svg viewBox="0 0 320 180" role="img" aria-label="Schematisk rymdfigur med basyta och mått">'+b+'</svg>':'';
}
function geometryVisual(shape,mode,step,fallback){
 const V=window.EDUVisual;
 if(shape==='square')return V.rectangle(mode==='Omkrets'?'O':'A','s','s',Math.min(step,2));
 if(shape==='rect')return V.rectangle(mode==='Omkrets'?'O':'A','b','h',Math.min(step,2));
 if(shape==='cube')return V.cube(mode==='Volym'?'V':'A','s',Math.min(step,2));
 if(shape==='trap')return V.trap(false);
 if(shape==='tri'||shape==='para'){
 const triangle=shape==='tri',outline=triangle?'65,130 255,130 65,30':'35,130 225,130 285,30 95,30';
 const complement=triangle?'<polygon class="edu-reveal" points="65,30 255,30 255,130" fill="#e9c983" stroke="#356b57"/>':'<path d="M35 130 L95 30 V130 Z" fill="#e9c983" stroke="#356b57" stroke-dasharray="4 3"/><path class="edu-reveal" d="M225 130 L285 30 V130 Z" fill="#e9c983" stroke="#356b57"/>';
 return '<svg viewBox="0 0 320 180" role="img" aria-label="Bas och vinkelrät höjd"><polygon points="'+outline+'" fill="#b9ddc9" stroke="#356b57"/>'+(step>0&&mode==='Area'?complement:'')+'<path d="M'+(triangle?65:95)+' 30 V130" stroke="#a65a12" stroke-dasharray="4 3"/><text x="150" y="150" fill="#175da5">b</text><text x="'+(triangle?50:105)+'" y="80" fill="#a65a12">h</text></svg>';
 }
 if(shape==='circle'){return '<svg viewBox="0 0 320 180" role="img" aria-label="Cirkel med radie"><circle cx="160" cy="85" r="65" fill="'+(mode==='Area'&&step>0?'#b9ddc9':'none')+'" stroke="#356b57" stroke-width="2"/>'+(mode==='Omkrets'&&step>0?'<circle class="perimeter-trace" cx="160" cy="85" r="65" pathLength="100" fill="none" stroke="#c58a32" stroke-width="5"/>':'')+'<path d="M160 85 H225" stroke="#175da5" stroke-width="3"/><circle cx="160" cy="85" r="3"/><text x="190" y="77" fill="#175da5">r</text></svg>'}
 return solidVisual(shape,mode,step)||fallback(shape);
}
function geometry(data,visual){const lab=window.EDUTopicGeometry.stacks[0].bank;const special={'Rektangel:Area':lab[1].model,'Rektangel:Omkrets':lab[0].model,'Kub:Volym':lab[3].model,'Kub:Begränsningsarea':lab[2].model,'Trapets:Area':lab[4].model};return data.map(d=>({label:d[0],models:d[2].map(m=>{const key=d[0]+':'+m[0];const row=geo.find(x=>x[0]===d[0]&&x[1]===m[0]);if(!row)throw Error('Missing lesson '+key);const model=special[key]?{...special[key],title:m[0]}:{title:m[0],frames:row.slice(3).map((line,i)=>({...frame(i===0?row[2]:line.startsWith('B =')?'Beräkna basytan.':line.startsWith('V =')?'Beräkna volymen med basytan och höjden.':line.startsWith('O =')?'Summera längderna runt figuren.':'Förenkla uttrycket till formeln.',colored(line)),svg:geometryVisual(d[1],m[0],i,visual)}))};return {...model,frames:[...model.frames,...exampleFrames(geoExamples[geo.indexOf(row)]).map(f=>({...f,svg:geometryVisual(d[1],m[0],2,visual)}))]}})}))}
const explanations=["Multiplicera samma faktor två gånger.","Skriv produkten utan multiplikationstecken.","Samla två likadana termer.","Olika variabler kan inte samlas.","Koefficienten ett skrivs normalt inte.","Noll gånger ett tal är noll.","En term minus sig själv är noll.","Samla tre likadana termer.","Addera koefficienterna 3 och 2.","Subtrahera koefficienterna 3 och 5.","Två positiva faktorer ger positiv produkt.","En negativ faktor ger negativ produkt.","En negativ faktor ger negativ produkt.","Två negativa faktorer ger positiv produkt.","Multiplicera båda termerna med −1.","Multiplicera båda termerna med −1.","Multiplicera a med varje term.","Multiplicera a med varje term.","Multiplicera −a med varje term.","Multiplicera −a med varje term.","Distribuera a över summan.","Multiplicera varje term i första parentesen med varje term i andra.","Skriv kvadraten som två faktorer.","Skriv kvadraten som två faktorer.","Multiplicera parenteserna; blandtermerna tar ut varandra.","Bryt ut den gemensamma faktorn a.","Bryt ut a ur båda termerna.","Använd konjugatregeln baklänges.","Identifiera kvadraten av en summa.","Identifiera kvadraten av en differens.","Addera exponenterna vid samma bas.","Multiplicera exponenterna.","Kvadrera båda faktorerna.","Subtrahera exponenterna; basen får inte vara noll.","Dividera ett tal med sig självt, utom noll.","Förkorta den gemensamma faktorn a, som inte får vara noll.","En nollte potens är ett för en bas som inte är noll.","Subtrahera a från båda sidor.","Addera a till båda sidor.","Dividera båda sidor med a, som inte får vara noll.","Multiplicera båda sidor med a, som inte får vara noll.","Subtrahera b och dividera därefter med a."];
function algebra(bank){let index=0;const groups=[];let group;for(const node of bank.children){if(node.tagName==='H3'){group={label:node.textContent,models:[]};groups.push(group)}else if(node.classList.contains('rule')){const raw=node.textContent;const parts=raw.includes('⇒')?raw.split(' ⇒ '):raw.split(/\s+=\s+/);const i=index++;const frames=[frame('Utgå från uttrycket.',parts[0]),...parts.slice(1).map((p,j)=>frame(j===0?explanations[i]:'Förenkla nästa mellanled.',raw.includes('⇒')?raw.split(' ⇒ ')[Math.min(j+1,raw.split(' ⇒ ').length-1)]:parts[0]+' = '+p))];const intermediate={22:['(a + b)(a + b)','a² + ab + ab + b²'],23:['(a − b)(a − b)','a² − ab − ab + b²'],24:['a² + ab − ab − b²'],21:['a(c + d) + b(c + d)'],37:['x + a − a = b − a'],38:['x − a + a = b + a'],39:['ax / a = b / a'],40:['(x / a) × a = b × a'],41:['ax + b − b = c − b','ax = c − b','ax / a = (c − b) / a']}[i];if(intermediate){const final={...frames[frames.length-1],text:'Förenkla till slutresultatet.'};frames.splice(1,frames.length-1,...intermediate.map((line,j)=>frame(j===0?explanations[i]:'Förenkla uttrycket.',line)),final)}group.models.push({title:raw,frames:[...frames.map((f,j)=>({...f,math:f.math.map(colored),svg:algebraVisual(i,f.math[0],j)})),...exampleFrames(examples[i]),...(raw.includes('≠')?[frame('Kom ihåg villkoret: nämnaren får inte vara noll.',colored(raw.slice(raw.lastIndexOf('('))))]:[])]})}}if(index!==explanations.length)throw Error('Algebra coverage mismatch');return groups.filter(g=>g.models.length)}
return {mount,geometry,algebra,frame};
})();

window.EDULiveUI={dots(el,active,count,choose){el.hidden=false;el.replaceChildren(...Array.from({length:count},(_,i)=>{const b=document.createElement('button');b.type='button';b.textContent=i===active?'●':'○';b.setAttribute('aria-label','Visa steg '+(i+1));if(i===active)b.setAttribute('aria-current','step');b.onclick=()=>choose(i);return b}))},bindSteps(panel,back,next){panel.tabIndex=0;let start=null;const move=d=>{const b=d<0?back:next;if(b.hidden||b.disabled)return false;b.click();return true};panel.addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});panel.addEventListener('touchcancel',()=>start=null);panel.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)},{passive:true});panel.addEventListener('keydown',e=>{if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&move(e.key==='ArrowLeft'?-1:1)){e.preventDefault();e.stopPropagation()}})}};
