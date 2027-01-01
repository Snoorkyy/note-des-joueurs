/* Inscription à L’Hebdo EuroLeague France (ex « lettre du samedi », nom gardé pour l’étiquette Kit) : bas de page (remplace le formulaire MailPoet) et fin d'article.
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
function bloc(cl,id){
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
var hote=D.createElement('div');hote.className='elf-lettre';var so=hote.attachShadow({mode:'open'});var st=D.createElement('style');st.textContent=CSS;so.appendChild(st);so.appendChild(el);return hote}
function run(){
polices();
var old=D.querySelector('.et_pb_signup_0_tb_footer');
if(old&&old.parentNode)old.parentNode.replaceChild(bloc('elf-lt-p','elfltp'),old);
var c=D.body.classList.contains('single-post')&&D.querySelector('.et_pb_post_content_0_tb_body');
if(c)c.appendChild(bloc('elf-lt-a','elflta'));
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',run);else run();
})();
