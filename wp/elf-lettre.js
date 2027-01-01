/* Inscription à L’Hebdo EuroLeague France (ex « lettre du samedi », nom gardé pour l’étiquette Kit) : bas de page (remplace le formulaire MailPoet), fin d'article
   et page d'inscription /hebdo/ (<div id="elf-hebdo">, aperçu : wp/hebdo/).
   Envoi direct au formulaire Kit « Site - Lettre du samedi », sans script ni cookie Kit. Chargé par elf-article.js.
   Si ce script ne charge pas, l'ancien formulaire reste affiché. */
(function(){
if(window.elfLettre||location.search.indexOf('et_fb')>-1)return;window.elfLettre=1;
var URL_KIT='https://app.kit.com/forms/10431238/subscriptions',TAG='28131185',B='https://note-des-joueurs.pages.dev/',D=document;
var PROMESSE='Après chaque journée, le meilleur cinq et les notes des Français.';
function polices(){var s=D.createElement('style');s.id='elf-lettre-css';s.textContent="@font-face{font-family:'ELF Anton';src:url("+B+"wp/fonts/anton-latin-400-normal.woff2) format('woff2');font-display:swap}"+
"@font-face{font-family:'ELF Barlow';font-weight:700;src:url("+B+"wp/fonts/barlow-condensed-latin-700-normal.woff2) format('woff2');font-display:swap}";D.head.appendChild(s)}
/* styles isolés du thème (shadow DOM) : Divi impose sinon ses couleurs aux textes des articles */
var CSS=":host{display:block;font-family:'Source Sans Pro','Source Sans 3',system-ui,sans-serif}.elf-lt{box-sizing:border-box;position:relative;background:#2A1566;border-radius:8px;padding:24px;color:#fff;text-align:left}"+
".elf-lt *{box-sizing:border-box}"+
".elf-lt .t{font:400 28px/1.15 'ELF Anton',Anton,Impact,sans-serif;letter-spacing:0;text-transform:uppercase;color:#fff;margin:0 0 8px;padding:0}"+
".elf-lt p{font-size:17px;line-height:1.4;color:#fff;margin:0 0 14px;padding:0}"+
".elf-lt form{display:flex;gap:8px;margin:0;flex-wrap:wrap}"+
".elf-lt input.m{font-family:inherit;flex:1 1 200px;min-width:0;width:auto;height:48px;border:0;border-radius:4px;background:#fff;color:#1E0F4F;font-size:16px;padding:0 14px;margin:0}"+
".elf-lt input.m::placeholder{color:#6a5f92;opacity:1}"+
".elf-lt button{flex:0 0 auto;height:48px;border:0;border-radius:4px;background:#f3cf6b;color:#1E0F4F;font:700 20px/1 'ELF Barlow','Saira Condensed',sans-serif;padding:0 20px;cursor:pointer}"+
".elf-lt button:hover{background:#ffe08a}.elf-lt button[disabled]{opacity:.6;cursor:default}"+
".elf-lt input.m:focus-visible,.elf-lt button:focus-visible{outline:3px solid #f3cf6b;outline-offset:2px}"+
".elf-lt .hp{position:absolute;left:-9999px;width:1px}"+
".elf-lt p.r{margin:10px 0 0}.elf-lt p.r:empty{display:none}"+
".elf-lt small{display:block;font-size:14px;line-height:1.4;color:#d5cdf5;margin-top:10px}.elf-lt small a{color:#d5cdf5;text-decoration:underline}"+
".elf-lt-a{max-width:720px;margin:34px auto}"+
".elf-lt-p{padding:20px;margin-top:10px}.elf-lt-p .t{font-size:23px}.elf-lt-p button{flex:1 1 100%}"+
"@media(max-width:600px){.elf-lt button{flex:1 1 100%}}";
/* page d'inscription /hebdo/ */
var CSSP=":host{display:block;background:#1a0c46 radial-gradient(900px 620px at 85% 0,#4a25a8 0,transparent 75%);color:#fff;font-family:'Source Sans Pro','Source Sans 3',system-ui,sans-serif}*{box-sizing:border-box}"+
".p{max-width:1080px;margin:0 auto;padding:72px 24px 88px;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:72px;align-items:center}"+
"h1{font:400 66px/1.14 'ELF Anton',Anton,Impact,sans-serif;text-transform:uppercase;margin:0 0 22px;padding:0;color:#fff;text-wrap:balance}"+
"h1 em{font-style:normal;display:block;background:linear-gradient(#fff 10%,#a58be8 92%);padding-top:.14em;margin-top:-.02em;-webkit-background-clip:text;background-clip:text;color:transparent}"+
".i{font-size:20px;line-height:1.5;margin:0 0 24px;max-width:32em}.n{font-size:17px;line-height:1.45;color:#d5cdf5;margin:18px 0 0}.n:empty{display:none}"+
".f .elf-lt{background:none;padding:0}.f .t,.f .elf-lt>p:not(.r){display:none}.f .elf-lt form{max-width:520px}"+
"figure{margin:0}.tel{height:620px;overflow-y:auto;border:9px solid #0a0524;border-radius:38px;background:#24105C;box-shadow:0 24px 60px #0a052499;scrollbar-width:none}.tel::-webkit-scrollbar{display:none}"+
".tel:focus-visible{outline:3px solid #f3cf6b;outline-offset:3px}.tel img{display:block;width:100%;height:auto}figcaption{text-align:center;font-size:16px;color:#d5cdf5;margin-top:14px}"+
"@media(max-width:860px){.p{grid-template-columns:minmax(0,1fr);gap:44px;padding:36px 20px 56px}h1{font-size:44px;margin-bottom:16px}.i{font-size:18px;margin-bottom:20px}figure{width:100%;max-width:340px;margin:0 auto}.tel{height:560px}}";
/* prochain numéro : après la dernière journée de la semaine en cours ou à venir (une seule lettre par semaine) */
function prochain(el){fetch(B+'data.json').then(function(r){return r.json()}).then(function(d){
var auj=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),sem={};
d.fixtures.forEach(function(f){var x=new Date(f[1]+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-(x.getUTCDay()+6)%7);var k=x.toISOString().slice(0,10),s=sem[k]||(sem[k]={j:{},n:{},fin:''});s.n[f[0]]=(s.n[f[0]]||0)+1;if(f[1]>s.fin)s.fin=f[1]});
var k=Object.keys(sem).sort().filter(function(k){return sem[k].fin>=auj})[0];if(!k)return;
var s=sem[k],js=Object.keys(s.n).filter(function(n){return s.n[n]>5});if(!js.length)return;
var q=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(s.fin+'T12:00:00Z'));
el.textContent=js.length>1?'Le prochain numéro arrive après les J'+js.join(' et J')+', qui se terminent le '+q+'.':'Le prochain numéro arrive après la J'+js[0]+', qui se termine le '+q+'.'}).catch(function(){})}
function page(h){
var so=h.attachShadow({mode:'open'});
so.innerHTML='<style>'+CSSP+CSS.replace(':host{display:block;',':host{')+'</style><div class="p"><div><h1>La journée d’EuroLeague<em>dans ta boîte mail</em></h1>'+
'<p class="i">L’Hebdo EuroLeague France part après chaque journée, avec notre cinq, les notes des Français, tous les scores, le classement et nos derniers articles. C’est gratuit.</p>'+
'<div class="f"></div><p class="n"></p></div>'+
'<figure><div class="tel" tabindex="0" role="region" aria-label="Aperçu de L’Hebdo"><img src="'+B+'wp/hebdo/apercu-j20.webp" width="640" height="5969" alt="L’Hebdo de la journée 20 : l’article de tête, le cinq de la journée mené par Zach Leday, les notes des Français, les scores et le classement."></div><figcaption>Exemple avec la J20, à faire défiler</figcaption></figure></div>';
so.querySelector('.f').appendChild(formulaire('elf-lt-h','elflth'));
prochain(so.querySelector('.n'))}
function formulaire(cl,id){
var el=D.createElement('section');el.className='elf-lt '+cl;el.setAttribute('aria-labelledby',id+'t');
el.innerHTML='<div class="t" id="'+id+'t" role="heading" aria-level="2">L’Hebdo EuroLeague France</div><p>'+PROMESSE+'</p>'+
'<form novalidate><input class="m" type="email" name="email_address" autocomplete="email" required placeholder="Ton adresse mail" aria-label="Ton adresse mail" aria-describedby="'+id+'r">'+
'<input class="hp" type="text" name="site_web" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit">Je m’inscris</button></form>'+
'<p class="r" id="'+id+'r" role="status" aria-live="polite"></p>'+
'<small>Un mail par semaine au maximum, désinscription en un clic. <a href="/declaration-de-confidentialite-ue/">Confidentialité</a></small>';
var f=el.querySelector('form'),m=el.querySelector('.m'),b=el.querySelector('button'),r=el.querySelector('.r');
f.addEventListener('submit',function(ev){ev.preventDefault();
var a=m.value.trim();
if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a)){r.textContent='Vérifie ton adresse mail, elle semble incomplète.';m.setAttribute('aria-invalid','true');m.focus();return}
m.removeAttribute('aria-invalid');
if(f.querySelector('.hp').value)return;
b.disabled=true;r.textContent='Envoi en cours…';
var d=new FormData();d.append('email_address',a);d.append('tags[]',TAG);
fetch(URL_KIT,{method:'POST',headers:{Accept:'application/json'},body:d}).then(function(x){return x.json()}).then(function(j){
if(j&&j.status==='success'){f.style.display='none';r.textContent='C’est presque fait : ouvre le mail qu’on vient de t’envoyer et clique pour confirmer. Pense à regarder dans les spams.'}
else if(j&&j.url){location.href=j.url}
else{b.disabled=false;r.textContent='L’inscription n’a pas marché. Vérifie ton adresse et réessaie.'}
}).catch(function(){b.disabled=false;r.textContent='Connexion impossible. Réessaie dans un instant.'})});
return el}
function bloc(cl,id){
var el=formulaire(cl,id);
var hote=D.createElement('div');hote.className='elf-lettre';var so=hote.attachShadow({mode:'open'});var st=D.createElement('style');st.textContent=CSS;so.appendChild(st);so.appendChild(el);return hote}
function run(){
polices();
var h=D.getElementById('elf-hebdo');if(h)page(h);
var old=D.querySelector('.et_pb_signup_0_tb_footer');
if(old&&old.parentNode)old.parentNode.replaceChild(bloc('elf-lt-p','elfltp'),old);
var c=D.body.classList.contains('single-post')&&D.querySelector('.et_pb_post_content_0_tb_body');
if(c)c.appendChild(bloc('elf-lt-a','elflta'));
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',run);else run();
})();
