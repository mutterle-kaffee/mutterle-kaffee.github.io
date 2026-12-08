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
 ['logo','✨','Das mutterle-Logo in den Milchschaum zaubern',3,1,1,1],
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
function liste(k){const w=k&&k.wa_liste,o={};if(w&&typeof w==='object'&&!Array.isArray(w)){K.forEach(a=>{if(w[a[0]]!=null)o[a[0]]=zahl(a[0],w[a[0]])})}if(!Object.keys(o).length)K.forEach(a=>o[a[0]]=a[4]);return o}
// Reihenfolge ohne Plan: leicht, mittel, schwer reihum – so folgt nie zweimal dieselbe Stufe, solange es geht.
function reihe(L){const T=[1,2,3].map(s=>K.filter(a=>a[3]===s&&L[a[0]]!=null).map(a=>a[0])),R=[];for(let i=0;R.length<Object.keys(L).length&&i<99;i++)T.forEach(t=>{if(t[i])R.push(t[i])});return R}
function fuer(k,mo){const L=liste(k),P=k&&k.wa_plan&&typeof k.wa_plan==='object'?k.wa_plan:{};let id=P[mo],geplant=true;if(!id||L[id]==null){geplant=false;const R=reihe(L);id=R[((wochenNr(mo)%R.length)+R.length)%R.length]}const a=info(id);if(!a)return null;
 return {id,n:L[id],w:mo,ic:a[1],titel:titel(id,L[id]),stufe:a[3],stufeTxt:STUFE[a[3]],ziel:ziel(id,L[id]),geplant}}
function jetzt(k,d){if(!k||k.wa_an!==true)return null;try{return fuer(k,montag(d))}catch(e){return null}}
function stand(a){try{const P=JSON.parse(localStorage.getItem('mut_wa')||'null');if(a&&P&&P.w===a.w&&P.id===a.id)return {c:Math.min(a.ziel,P.c||0),ok:!!P.ok}}catch(e){}return {c:0,ok:false}}
function restTage(d){d=d||new Date();return 7-((d.getDay()+6)%7)}
g.mutWA={K,STUFE,info,zahl,titel,ziel,montag,plusWochen,liste,reihe,fuer,jetzt,stand,restTage};
})(typeof window!=='undefined'?window:this);
