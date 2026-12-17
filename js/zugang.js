/* 17.12.2026 (Paul): Zugang trotz „Kurz geschlossen“.
   - WARTUNG = true: das Spiel ist für alle zu, außer man hat den Code.
   - Code einmal eingeben (oder Einladungslink mit ?code=…) → dieses Gerät bleibt drin.
   - Groß/klein, Leerzeichen und Punkte sind egal.
   - Gespeichert wird nur eine verschlüsselte Form (Schlüssel „mutzugang“, ohne mut_-Vorsilbe,
     damit ein Spiel-Neustart den Zugang nicht löscht).
   - Paul selbst kommt weiter mit ?trotzdem=1 rein.
   - Neues Codewort = alle alten Zugänge sind weg: einfach die Liste H austauschen. */
(function(){
  var WARTUNG=true;
  var H=['136fyx1wlmx','i4sgq5do9t']; /* mutterle11, mutterle1 */
  function norm(t){return String(t||'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'')}
  function hash(str){var h1=0xdeadbeef^7,h2=0x41c6ce57^7;for(var i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
  function codeOk(t){return H.indexOf(hash(norm(t)))>=0}
  function merken(t){try{localStorage.setItem('mutzugang',hash(norm(t)))}catch(e){}}
  function da(){try{return H.indexOf(localStorage.getItem('mutzugang'))>=0}catch(e){return false}}
  /* Einladungslink: …?code=… */
  try{var q=new URLSearchParams(location.search).get('code');if(q&&codeOk(q))merken(q)}catch(e){}
  window.mutZugang={ok:codeOk,da:da,hash:function(t){return hash(norm(t))}};

  /* an = soll die Seite zu sein? (paul.html: WARTUNG; Testseite: nur mit ?wartung=1) */
  window.mutWartung=function(an){
    if(an===undefined)an=WARTUNG;
    if(!an||/[?&]trotzdem=1/.test(location.search)||da())return;
    window.__weg=1;
    var inApp=false;try{inApp=parent!==window&&!!parent.document.getElementById('spielzu')}catch(e){}
    document.write('<style>body>*:not(#wartung){display:none!important}html,body{margin:0;height:100%;background:#efe7da}#wartung{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;font-family:Archivo,system-ui,sans-serif;color:#3a2f25}#wartung .k{background:#fffdf6;border-radius:24px;padding:32px 28px;max-width:360px;width:100%;box-sizing:border-box;text-align:center;box-shadow:0 8px 24px rgba(58,47,37,.12)}#wartung h1{margin:10px 0 8px;font-size:28px;font-weight:900}#wartung p{margin:0 0 18px;font-size:16px;line-height:1.45;color:#5a4a3a}#wartung a{display:inline-block;background:#4a65b5;color:#fffdf6;text-decoration:none;font-weight:800;padding:12px 20px;border-radius:999px}#wartung form{margin:4px 0 16px;padding-top:16px;border-top:2px dashed #e2d8c6}#wartung form small{display:block;font-size:13px;font-weight:700;color:#7a6a58;margin-bottom:8px}#wartung .z{display:flex;gap:8px}#wartung input{flex:1;min-width:0;font:700 16px Archivo,system-ui,sans-serif;padding:11px 14px;border:2.5px solid #1d1d1b;border-radius:14px;background:#fff;color:#1d1d1b;outline:none}#wartung button{font:900 15px Archivo,system-ui,sans-serif;padding:0 16px;border:2.5px solid #1d1d1b;border-radius:14px;background:#f3cc3b;color:#1d1d1b;box-shadow:0 3px 0 #1d1d1b;cursor:pointer}#wartung button:active{transform:translateY(2px);box-shadow:0 1px 0 #1d1d1b}#wartung .f{display:block;min-height:18px;margin-top:8px;font-size:13px;font-weight:800;color:#c93327}#wartung .wackel{animation:zgw .4s}@keyframes zgw{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}#wartung .rein{animation:zgr .5s ease forwards}@keyframes zgr{to{transform:scale(1.04);opacity:0}}</style>');
    document.addEventListener('DOMContentLoaded',function(){
      var d=document.createElement('div');d.id='wartung';
      d.innerHTML='<div class="k"><svg width="120" height="40" viewBox="0 0 120 40" aria-hidden="true"><circle cx="14" cy="20" r="11" fill="#f3cc3b"/><rect x="34" y="12" width="20" height="16" fill="#a0bccf"/><polygon points="72,8 84,30 60,30" fill="#d95727"/><path d="M92 30a12 12 0 0 1 24 0z" fill="#c93327"/></svg><h1>Kurz geschlossen</h1><p>Paul baut gerade um. Das Spiel ist bald wieder da – schau einfach später nochmal vorbei.</p>'
        +'<form autocomplete="off"><small>Du hast einen Code von Paul?</small><div class="z"><input name="c" placeholder="Code" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="submit">Rein ☕</button></div><span class="f"></span></form>'
        +(inApp?'':'<a href="index.html">Zur Startseite</a>')+'</div>';
      document.body.appendChild(d);
      var f=d.querySelector('form'),i=f.querySelector('input'),fe=f.querySelector('.f'),k=d.querySelector('.k');
      f.onsubmit=function(e){e.preventDefault();
        if(codeOk(i.value)){merken(i.value);k.classList.add('rein');setTimeout(function(){location.replace(location.pathname)},450)}
        else{fe.textContent=i.value.trim()?'Der Code passt leider nicht.':'Bitte den Code eingeben.';k.classList.remove('wackel');void k.offsetWidth;k.classList.add('wackel');try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}
      };
    });
  };
})();
