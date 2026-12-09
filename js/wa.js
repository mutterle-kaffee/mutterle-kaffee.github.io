/* Aktion der Woche: Katalog und Auswahl. Eine Quelle für Spiel, App und Zentrale.
   Eintrag: [id, Symbol, Titel ({n} = Zahl), Stufe 1 leicht / 2 mittel / 3 schwer, Standard, kleinster, größter Wert] */
(function(g){
const K=[
 ['tage','📅','An {n} Tagen im Café vorbeischauen',1,3,2,6],
 ['kaffee','☕','{n} Kaffees gießen',1,30,10,150],
 ['herzen','♥','{n} gute Taten vollbringen',1,15,5,80],
 ['schichten','🕘','{n} Schichten spielen',1,3,2,10],
 ['giessen','💧','{n}-mal das Beet gießen',1,3,2,10],
 ['blumen','💐','{n} Blumen verschenken',1,5,2,20],
 ['alles','✅','{n}-mal im ruhigen Café alles erledigen',2,2,2,6],
 ['gaeste','😊','{n} Gäste glücklich machen',2,60,20,300],
 ['tassen','🏅','{n} Barista-Punkte sammeln',2,20,5,200],
 ['flow','⚡','{n}-mal in den Barista-Flow kommen',2,3,2,15],
 ['fund','🔎','{n} Fundsachen zurückgeben',2,2,2,5],
 ['klavier','🎹','{n}-mal am Klavier für Stimmung sorgen',2,2,2,10],
 ['kind','🧸','{n} Kinder trösten',2,3,2,10],
 ['helfen','🛠️','{n}-mal jemandem aus der Klemme helfen',2,3,2,10],
 ['stamm','⭐','Den Stammgast {n}-mal glücklich machen',2,2,2,5],
 ['papier','🗂️','Den Papierkram erledigen',2,1,1,1],
 ['geheimnis','🔍','Das Geheimnis der Woche lüften',2,1,1,1],
 ['gaeste1','🏃','{n} glückliche Gäste in einer einzigen Schicht',3,25,10,60],
 ['schicht','🏆','Eine ganze Schicht bis Ladenschluss schaffen',3,1,1,1],
 ['ruhig','😌','Ganze Schicht, höchstens {n}-mal Ärger',3,1,1,3],
 ['kritiker','🌟','5 Sterne vom Kritiker holen',3,1,1,1],
 ['schwan','🦢','Einen Schwan in den Milchschaum zaubern',3,1,1,1],
 ['flashmob','💃','Einen Flashmob im Café auslösen',3,1,1,1]
];
const STUFE=['','leicht','mittel','schwer'];
const info=id=>K.find(a=>a[0]===id)||null;
const zahl=(id,v)=>{const a=info(id);if(!a)return 0;v=Math.round(Number(v));return isFinite(v)&&v>=a[5]&&v<=a[6]?v:a[4]};
const titel=(id,n)=>{const a=info(id);return a?a[2].replace('{n}',zahl(id,n)):''};
const ziel=(id,n)=>id==='ruhig'?1:zahl(id,n);
const p2=x=>String(x).padStart(2,'0');
function montag(d){d=d||new Date();const t=(d.getDay()+6)%7,m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-t);return m.getFullYear()+'-'+p2(m.getMonth()+1)+'-'+p2(m.getDate())}
function wochenNr(mo){const t=mo.split('-').map(Number);return Math.floor((Date.UTC(t[0],t[1]-1,t[2])-Date.UTC(1970,0,5))/864e5/7)}
function plusWochen(mo,n){const t=mo.split('-').map(Number),d=new Date(t[0],t[1]-1,t[2]+7*n);return montag(d)}
// eingeschaltete Aktionen: {id: Zahl}. Fehlt die Liste, gelten alle mit ihrem Standard.
// Seit 09.12.2026: Ist das Geheimnis ein eigener Stempel (wg_stempel), steht es nicht mehr in der Aufgabenliste.
function liste(k){const w=k&&k.wa_liste,o={};if(w&&typeof w==='object'&&!Array.isArray(w)){K.forEach(a=>{if(w[a[0]]!=null)o[a[0]]=zahl(a[0],w[a[0]])})}if(!Object.keys(o).length)K.forEach(a=>o[a[0]]=a[4]);if(k&&k.wg_stempel===true&&Object.keys(o).length>1)delete o.geheimnis;return o}
// Reihenfolge ohne Plan: leicht, mittel, schwer reihum – so folgt nie zweimal dieselbe Stufe, solange es geht.
function reihe(L){const T=[1,2,3].map(s=>K.filter(a=>a[3]===s&&L[a[0]]!=null).map(a=>a[0])),R=[];for(let i=0;R.length<Object.keys(L).length&&i<99;i++)T.forEach(t=>{if(t[i])R.push(t[i])});return R}
const teil=(L,st)=>{const o={};K.forEach(a=>{if(L[a[0]]!=null&&st.indexOf(a[3])>=0)o[a[0]]=L[a[0]]});return o};
// Zwei Spiel-Stempel pro Woche. Jeder Platz kann jede Aufgabe tragen: erst der Wochenplan (wa_plan/wa_plan2), dann die feste Wahl (wa_fest1/wa_fest2), sonst wechselt es reihum (Platz 1 leicht/mittel, Platz 2 schwer). Mit wa_zwei:false gibt es nur Platz 1.
function fuer(k,mo,slot){if(slot===3)return fuer3(k,mo);slot=slot===2?2:1;const L=liste(k),zwei=!(k&&k.wa_zwei===false),pl=n=>{const P=k&&k[n];return P&&typeof P==='object'&&!Array.isArray(P)?P:{}},fest=n=>{const v=k&&k[n];return typeof v==='string'&&info(v)?v:''};
 const wahl=(M,wunsch,ohne)=>{let id=wunsch,geplant=true;if(id==='geheimnis'&&k&&k.wg_stempel===true)id='';if(!id||!info(id)||id===ohne||(Array.isArray(ohne)&&ohne.indexOf(id)>=0)){geplant=false;const Rr=reihe(M);if(!Rr.length)return null;id=Rr[((wochenNr(mo)%Rr.length)+Rr.length)%Rr.length]}const a=info(id),n=L[id]!=null?L[id]:a[4];return {id,n,w:mo,slot,ic:a[1],titel:titel(id,n),stufe:a[3],stufeTxt:STUFE[a[3]],ziel:ziel(id,n),geplant}};
 let L1=zwei?teil(L,[1,2]):L;if(!Object.keys(L1).length)L1=L;const a1=wahl(L1,pl('wa_plan')[mo]||fest('wa_fest1'),'');if(slot===1)return k&&k.wa_eins===false?null:a1;if(!zwei||!a1)return null;
 let L2=teil(L,[3]);delete L2[a1.id];if(!Object.keys(L2).length){L2=Object.assign({},L);delete L2[a1.id]}return wahl(L2,pl('wa_plan2')[mo]||fest('wa_fest2'),a1.id)}
// Platz 3 (seit 09.12.2026): nur mit wa_drei:true. Nimmt keine Aufgabe, die Platz 1 oder 2 in dieser Woche schon haben.
function fuer3(k,mo){const L=liste(k),pl=k&&k.wa_plan3,P=pl&&typeof pl==='object'&&!Array.isArray(pl)?pl:{},f=k&&typeof k.wa_fest3==='string'&&info(k.wa_fest3)?k.wa_fest3:'';
 const a1=fuer(k,mo,1)||fuer(Object.assign({},k,{wa_eins:true}),mo,1),a2=fuer(Object.assign({},k,{wa_zwei:true}),mo,2),oh=[a1&&a1.id,a2&&a2.id].filter(Boolean);
 let L3=teil(L,[2]);oh.forEach(x=>delete L3[x]);if(!Object.keys(L3).length){L3=Object.assign({},L);oh.forEach(x=>delete L3[x])}if(!Object.keys(L3).length)return null;
 let id=P[mo]||f,geplant=true;if(id==='geheimnis'&&k&&k.wg_stempel===true)id='';if(!id||!info(id)||oh.indexOf(id)>=0){geplant=false;const Rr=reihe(L3);if(!Rr.length)return null;id=Rr[((wochenNr(mo)+1)%Rr.length+Rr.length)%Rr.length]}
 const a=info(id),n=L[id]!=null?L[id]:a[4];return {id,n,w:mo,slot:3,ic:a[1],titel:titel(id,n),stufe:a[3],stufeTxt:STUFE[a[3]],ziel:ziel(id,n),geplant}}
function beide(k,d){if(!k||k.wa_an!==true)return [];try{const mo=montag(d);return [fuer(k,mo,1),fuer(k,mo,2),k.wa_drei===true?fuer3(k,mo):null].filter(Boolean)}catch(e){return []}}
function jetzt(k,d){return beide(k,d)[0]||null}
function stand(a){try{const P=JSON.parse(localStorage.getItem('mut_wa')||'null'),q=a&&P&&P.w===a.w&&P.s?P.s[a.slot]:null;if(q&&q.id===a.id)return {c:Math.min(a.ziel,q.c||0),ok:!!q.ok}}catch(e){}return {c:0,ok:false}}
// Stempel zu jeder Aufgabe: eine der fünf Logo-Formen (k Kreis, r Rechteck, d Dreieck, q Quadrat, h Halbkreis) in einer Markenfarbe. In der Zentrale änderbar (wa_st).
const FORMEN=['k','r','d','q','h'],FARBEN={gelb:'#f3cc3b',hell:'#a3c0d3',orange:'#d95727',blau:'#4a65b5',rot:'#c93327',gruen:'#3f9a5e'},FN=['gelb','hell','orange','blau','rot'];
const ST_FEST={schicht:['q','blau'],geheimnis:['h','rot'],kritiker:['d','gelb'],tage:['r','hell']};
function stempel(k,id){const i=Math.max(0,K.findIndex(a=>a[0]===id));let f=FORMEN[(i+4)%5],c=FN[(i+4)%5];if(ST_FEST[id]){f=ST_FEST[id][0];c=ST_FEST[id][1]}const x=k&&k.wa_st&&typeof k.wa_st==='object'?k.wa_st[id]:null;if(Array.isArray(x)&&FORMEN.indexOf(x[0])>=0&&FARBEN[x[1]]){f=x[0];c=x[1]}return {form:f,fn:c,farbe:FARBEN[c],ic:(info(id)||[0,'🎮'])[1]}}
const SF={k:'<circle cx="24" cy="24" r="19"/>',q:'<rect x="6" y="6" width="36" height="36" rx="5"/>',d:'<path d="M4 8H44L24 43Z"/>',h:'<path d="M34 4A20 20 0 0 0 34 44Z"/>',r:'<rect x="3" y="12" width="42" height="24" rx="4"/>'},SP={k:[24,30,17],q:[24,30,17],d:[24,24,13],h:[25,30,13],r:[24,29,15]};
function stSvg(s,gr,dreh,kl){const p=SP[s.form]||SP.k;return '<svg class="lst'+(kl?' '+kl:'')+'" viewBox="0 0 48 48" width="'+(gr||46)+'" height="'+(gr||46)+'" style="transform:rotate('+(dreh==null?-6:dreh)+'deg)" aria-hidden="true"><g fill="'+s.farbe+'" stroke="#1d1d1b" stroke-width="2.8" stroke-linejoin="round">'+(SF[s.form]||SF.k)+'</g><text x="'+p[0]+'" y="'+p[1]+'" text-anchor="middle" font-size="'+p[2]+'">'+s.ic+'</text></svg>'}
// Kurze Titel für enge Stellen (App)
const KURZ={schicht:'Ganze Schicht schaffen',ruhig:'Schicht mit wenig Ärger',gaeste1:'{n} Gäste in einer Schicht',alles:'{n}-mal alles erledigen',schwan:'Schwan zaubern',geheimnis:'Geheimnis lüften',flashmob:'Flashmob auslösen',helfen:'{n}-mal helfen',klavier:'{n}-mal Klavier spielen',stamm:'Stammgast {n}-mal glücklich',tage:'An {n} Tagen vorbeischauen',kritiker:'5 Sterne vom Kritiker'};
function kurz(id,n){return KURZ[id]?KURZ[id].replace('{n}',zahl(id,n)):titel(id,n)}
function restTage(d){d=d||new Date();return 7-((d.getDay()+6)%7)}
g.mutWA={K,STUFE,info,zahl,titel,ziel,montag,plusWochen,liste,reihe,teil,fuer,fuer3,beide,jetzt,stand,restTage,FORMEN,FARBEN,stempel,stSvg,kurz};
})(typeof window!=='undefined'?window:this);
