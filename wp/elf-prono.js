/* EuroLeague France : prono MVP de la journée. Chargé partout par elf-article.js.
   Trois affichages, isolés du thème (shadow DOM) : page /prono-mvp/ (<div id="elf-prono">), bande sur l'accueil, encadré à côté des articles.
   L'identifiant du joueur vit dans le navigateur, sur euroleague-france.com. Règles et points : jeux/prono-logic.js. */
(function(){
if(window.ELFProno)return;window.ELFProno=1;
var B='https://note-des-joueurs.pages.dev/',PAGE='https://www.euroleague-france.com/prono-mvp/';
var NM={OLY:'Olympiacos',ULK:'Fenerbahçe',PAM:'Valence',DUB:'Dubaï',PAN:'Panathinaïkos',RED:'Étoile Rouge',PAR:'Partizan',VIR:'Virtus',HTA:'Hapoël',TEL:'Maccabi',BAS:'Baskonia',ZAL:'Zalgiris',MAD:'Real Madrid',ASV:'LDLC ASVEL',PRS:'Paris',BAR:'Barcelone',BES:'Besiktas',IST:'Efes',MIL:'Milan',MUN:'Bayern'};
var page=document.getElementById('elf-prono'),home=document.getElementById('elf-home'),post=document.body.classList.contains('single-post');
if(!page&&!home&&!post)return;

var LS={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var OKDEV=/^[A-Za-z0-9-]{16,64}$/,DEV=LS.get('elf-dev');
function moi(){if(!OKDEV.test(DEV||'')){DEV=window.crypto&&crypto.randomUUID?crypto.randomUUID():'elf-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,14);LS.set('elf-dev',DEV)}return DEV}
var qd=OKDEV.test(DEV||'')?'&dev='+encodeURIComponent(DEV):'';

function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(u){return fetch(B+u).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})}
function post_(u,b){b.dev=moi();qd='&dev='+encodeURIComponent(DEV);return fetch(B+u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()}).catch(function(){return{error:'Pas de réseau. Réessaie dans un instant.'}})}
function f1(n){return(Math.round(n*10)/10).toFixed(1).replace('.',',')}
function pt(n){return String(Math.round(n*10)/10).replace('.',',')}
function nom(p){return p.split(' ').slice(1).join(' ')||p}
function quand(t,court){var d=new Date(t),o={timeZone:'Europe/Paris'},j=new Intl.DateTimeFormat('fr-FR',Object.assign({weekday:'long'},court?{}:{day:'numeric',month:'long'},o)).format(d),h=new Intl.DateTimeFormat('fr-FR',Object.assign({hour:'numeric',minute:'2-digit',hourCycle:'h23'},o)).format(d).split(':');return j+' à\u00a0'+(+h[0])+'\u00a0h'+(h[1]==='00'?'':'\u00a0'+h[1])}
function face(p,s){return'<img class="fc" src="'+B+'photos-c/'+esc(p)+'.webp" alt="" width="'+s+'" height="'+s+'" loading="lazy" onerror="this.style.visibility=\'hidden\'">'}

/* polices : présentes sur l'accueil, à ajouter ailleurs */
if(!home){var ff=document.createElement('style');ff.textContent=[['ELF Anton','anton','400'],['ELF Barlow','barlow-condensed','700']].map(function(f){return[['latin','U+0000-00FF,U+0152-0153,U+2000-206F,U+20AC'],['latin-ext','U+0100-0130,U+0132-0151,U+0154-024F,U+1E00-1EFF']].map(function(r){return'@font-face{font-family:"'+f[0]+'";font-weight:'+f[2]+';font-display:swap;src:url('+B+'wp/fonts/'+f[1]+'-'+r[0]+'-'+f[2]+'-normal.woff2) format("woff2");unicode-range:'+r[1]+'}'}).join('')}).join('');document.head.appendChild(ff)}

var CSS=':host{all:initial;display:block}*{box-sizing:border-box;margin:0;padding:0}'+
'.x{font:700 19px/1.3 "ELF Barlow","Barlow Condensed",sans-serif;color:#fff;-webkit-font-smoothing:antialiased}'+
'h2,h3,.an{font:400 30px/1.12 "ELF Anton",Anton,sans-serif;text-transform:uppercase;text-wrap:balance}'+
'a{color:inherit}button,input{font:inherit;color:inherit}'+
':focus-visible{outline:3px solid #fff;outline-offset:3px}'+
'.bt{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:4px 22px;border:0;border-radius:6px;background:#fff;color:#3D1A86;font-size:20px;text-decoration:none;cursor:pointer}'+
'.bt:hover{background:#E4D8FF}.bt:disabled{opacity:.55;cursor:default}'+
'.ln{background:none;border:0;padding:10px 0;text-decoration:underline;text-underline-offset:3px;cursor:pointer;color:#D9CDF7}'+
'.mu{color:#CBBEF0}.fc{display:block;border-radius:50%;background:#E9E2FA;object-fit:cover;flex:none}'+
'table{width:100%;border-collapse:collapse}td,th{padding:8px 0;border-top:1px solid rgba(255,255,255,.14);text-align:left;font-weight:700;vertical-align:middle}'+
'td:first-child{width:34px;color:#CBBEF0}td:last-child{text-align:right;white-space:nowrap}th{overflow-wrap:anywhere}th small{display:block;font-size:16px;color:#CBBEF0}'+
'tr.me td,tr.me th{background:#5A2BB5}tr.me td:first-child{padding-left:8px;color:#fff}tr.me td:last-child{padding-right:8px}.or{color:#F6D27A}'+
'.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}';
function shadow(host,css){var r=host.attachShadow({mode:'open'});r.innerHTML='<style>'+CSS+css+'</style><div class="x"></div>';return r}

function lignes(L,jour){return L.map(function(x){return'<tr class="'+(x.moi?'me':'')+'"><td>'+x.rang+'</td><th scope="row">'+esc(x.nom)+(x.moi?' (toi)':'')+(jour?'<small>'+esc(x.joueur)+'</small>':'')+'</th><td class="or">'+pt(x.pts)+' pts</td></tr>'}).join('')}
function table(C,jour,max){var L=(jour?C.journee:C.rows).slice(0,max),m=C.moi;if(!jour&&m&&!L.some(function(x){return x.moi}))L=L.concat([m]);
  return'<table><caption class="vh">Classement du prono MVP</caption><tbody>'+lignes(L,jour)+'</tbody></table>'}
function vide(P){return'<p class="mu">Le classement démarre après la J'+P.debut+'. Tout le monde part de zéro.</p>'}
function avant(P){var v=P.precedent;return v&&v.mvp.length?'<h3 style="font-size:22px;margin:18px 0 8px">MVP de la J'+v.r+'</h3>'+v.mvp.map(function(p,i){return'<p style="display:flex;align-items:center;gap:12px;margin:0 0 8px">'+face(p,64)+'<span>'+esc(v.noms[i])+'<br><span class="or">'+f1(v.note)+' sur 10</span></span></p>'}).join(''):''}

/* ---------- accueil ---------- */
function bande(){
  var emi=home.querySelector('.emi');if(!emi)return;
  Promise.all([get('api/prono?'+qd),get('api/prono?classement=1'+qd)]).then(function(a){var P=a[0],C=a[1];if(!P.r)return;
    var h=document.createElement('div');h.className='w elf-pr';h.style.marginTop='14px';var host=document.createElement('div');h.appendChild(host);emi.after(h);
    var r=shadow(host,'.g{display:grid;grid-template-columns:2fr 1fr;gap:14px}.a,.b{border-radius:8px;min-width:0;padding:20px 22px}.a{background:linear-gradient(100deg,#5A2BB5,#7A49DE)}.b{background:#2A1566}'+
      '.a h2{font-size:36px}.hd{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:10px}.a p{margin:6px 0 16px}.ps{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:18px}'+
      '.ps a{display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;text-align:center;line-height:1.1;padding:10px 4px;border-radius:8px;min-width:0;background:rgba(30,15,79,.42)}.ps a:hover{background:#1E0F4F}.ps .mu{font-size:16px;color:#E4D8FF}'+
      '@media(max-width:900px){.g{grid-template-columns:1fr}.a,.b{padding:18px 16px}.a h2{font-size:30px}.ps{grid-template-columns:repeat(3,1fr)}.ps a:nth-child(n+4){display:none}}');
    var mine=P.mine&&P.favoris.filter(function(f){return f.pid===P.mine})[0];
    r.querySelector('.x').innerHTML='<div class="g"><section class="a"><h2>'+(P.mine?'Ton MVP de la J'+P.r+(mine?' : '+esc(nom(mine.nom)):' est noté'):'Qui sera le MVP de la J'+P.r+' ?')+'</h2><p>'+(P.locked?'Les pronos sont fermés. Le résultat tombe après le dernier match.':(P.mine?'Tu peux changer d’avis jusqu’à ':'Choisis ton joueur avant ')+quand(P.lock,1)+'.')+'</p>'+
      '<div class="ps">'+P.favoris.slice(0,5).map(function(f){return'<a href="'+PAGE+'?joueur='+f.pid+'">'+face(f.pid,76)+'<span>'+esc(nom(f.nom))+'<br><span class="mu">'+esc(NM[f.club]||f.club)+'</span></span></a>'}).join('')+'</div>'+
      '<a class="bt" href="'+PAGE+'">'+(P.locked?'Voir les pronos':P.mine?'Changer mon prono':'Choisir un autre joueur')+'</a></section>'+
      '<section class="b"><div class="hd"><h2>Les pronos</h2><a href="'+PAGE+'#classement">Classement</a></div>'+(C.rows.length?table(C,0,6):vide(P)+avant(P))+'</section></div>';
  }).catch(function(){});
}

/* ---------- articles : à droite du texte sur grand écran, sous le texte sinon ---------- */
function cote(){
  var c=document.querySelector('.et_pb_post_content_0_tb_body');if(!c)return;
  Promise.all([get('api/prono?'+qd),get('api/prono?classement=1'+qd)]).then(function(a){var P=a[0],C=a[1];if(!P.r)return;
    var host=document.createElement('aside');host.setAttribute('aria-label','Prono MVP');c.after(host);
    var r=shadow(host,'.c{background:#2A1566;border-radius:8px;padding:18px;max-width:720px;margin:28px auto}.c h2{font-size:25px}.c p{margin:6px 0 12px;font-size:18px}.ps{display:flex;gap:12px;margin:0 0 14px}.ps a{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;text-decoration:none;font-size:17px;line-height:1.1}.bt{width:100%}.cl{margin-top:16px}.cl h3{font-size:20px;margin-bottom:8px}td,th{padding:6px 0;font-size:18px}'+
      ':host(.side) .c{width:264px;margin:0}:host(.side){position:fixed;z-index:50;transition:opacity .2s;opacity:0;visibility:hidden}:host(.side.on){opacity:1;visibility:visible}');
    r.querySelector('.x').innerHTML='<div class="c"><h2>'+(P.mine?'Ton prono est noté':'Qui sera le MVP de la J'+P.r+' ?')+'</h2><p class="mu">'+(P.locked?'Pronos fermés, résultat après le dernier match.':'Jusqu’à '+quand(P.lock,1)+'.')+'</p>'+
      (P.mine||P.locked?'':'<div class="ps">'+P.favoris.slice(0,3).map(function(f){return'<a href="'+PAGE+'?joueur='+f.pid+'">'+face(f.pid,62)+'<span>'+esc(nom(f.nom))+'</span></a>'}).join('')+'</div>')+
      '<a class="bt" href="'+PAGE+'">'+(P.mine||P.locked?'Voir les pronos':'Faire mon prono')+'</a>'+(C.rows.length?'<div class="cl"><h3>Le classement</h3>'+table(C,0,5)+'</div>':'')+'</div>';
    function place(){var q=c.getBoundingClientRect(),w=document.documentElement.clientWidth,side=w-q.right>=304&&innerHeight>=520;
      host.classList.toggle('side',side);if(!side){host.style.left=host.style.top='';return}
      host.style.left=(q.right+28)+'px';host.style.top='130px';host.classList.toggle('on',q.top<120&&q.bottom>130+host.offsetHeight)}
    addEventListener('scroll',place,{passive:true});addEventListener('resize',place);place();
  }).catch(function(){});
}

/* ---------- page du prono ---------- */
function grande(){
  /* la pastille « Meilleur Français » couvrirait le bouton de validation sur téléphone */
  var hp=document.createElement('style');hp.textContent='#elf-pa{display:none!important}';document.head.appendChild(hp);
  var r=shadow(page,'.x{background:#1E0F4F;padding:34px 0 48px;min-height:640px}.w{max-width:1216px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:32px;align-items:start}'+
    'h2.t{font-size:52px}.in{margin:10px 0 22px;max-width:60ch;font-size:21px}.de{display:grid;grid-template-columns:repeat(6,1fr);gap:12px 8px}'+
    '.pk{position:relative;background:none;border:0;cursor:pointer;border-radius:10px;padding:4px;transition:transform .2s;min-width:0}.pk canvas{display:block;width:100%!important;height:auto!important}.pk:hover:not(:disabled){transform:translateY(-4px)}.pk[aria-pressed=true]{background:#F6D27A;transform:translateY(-4px)}.pk:disabled{cursor:default}.pk:disabled canvas{opacity:.35}.pk small{position:absolute;left:4px;right:4px;top:42%;font-size:16px;line-height:1.1;text-align:center}'+
    '.se{margin:22px 0 0;max-width:480px;position:relative}.se label{display:block;margin-bottom:6px}.se input,.ps input{width:100%;height:48px;padding:0 14px;border-radius:6px;border:2px solid #7A55C9;background:#2A1566;font-size:20px}.se input::placeholder{color:#CBBEF0}'+
    '.li{list-style:none;background:#2A1566;border-radius:6px;margin-top:6px}.li button{display:flex;gap:10px;align-items:center;width:100%;min-height:50px;padding:6px 12px;background:none;border:0;text-align:left;cursor:pointer}.li button:hover{background:#3A1A8C}.li .mu{margin-left:auto}'+
    '.ok{position:sticky;bottom:12px;margin-top:24px;background:linear-gradient(100deg,#5A2BB5,#7A49DE);border-radius:8px;padding:16px 18px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;box-shadow:0 10px 30px rgba(8,2,30,.5)}.ok .an{font-size:26px;flex:1 1 220px}.ok .an span{display:block;font:700 18px/1.3 "ELF Barlow","Barlow Condensed",sans-serif;text-transform:none}'+
    '.fa{display:grid;grid-template-columns:220px 1fr;gap:28px;align-items:center;background:linear-gradient(100deg,#5A2BB5,#7A49DE);border-radius:8px;padding:24px}.fa canvas{width:100%!important;height:auto!important;display:block}.fa h2{font-size:42px}.fa p{margin:8px 0 16px}.ro{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}'+
    '.ck{display:flex;gap:10px;align-items:center;min-height:44px;cursor:pointer}.ck input{width:24px;height:24px;flex:none;accent-color:#F6D27A}.fa .pt{font-size:16px;color:#E4D8FF;margin:12px 0 0}.ps{margin-top:18px}.ps label{display:block;margin-bottom:6px}.ps div{display:flex;gap:8px;max-width:420px}.er{color:#FFD0D6;margin-top:10px}'+
    '.bo{background:#2A1566;border-radius:8px;padding:20px}.bo h2{margin-bottom:10px}.tb{display:flex;gap:6px;margin-bottom:12px}.tb button{min-height:44px;padding:0 14px;border:0;border-radius:6px;background:#1E0F4F;cursor:pointer}.tb button[aria-pressed=true]{background:#7A55C9}main>.tb{margin-bottom:18px}main>.tb button[aria-pressed=false]{background:#2A1566}'+
    '.re{margin-top:22px;border-top:1px solid rgba(255,255,255,.14);padding-top:16px}.re h3{font-size:22px;margin-bottom:6px}.pa{margin-top:22px}.pa li{list-style:none;display:flex;align-items:center;gap:12px;padding:8px 0;border-top:1px solid rgba(255,255,255,.14)}.pa li b{margin-left:auto}'+
    '@media(max-width:960px){.ok{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;margin:0}.ch{padding-bottom:130px}.w{grid-template-columns:minmax(0,1fr);padding:0 16px}h2.t{font-size:38px}.de{grid-template-columns:repeat(4,1fr)}}@media(max-width:560px){#mf{grid-template-columns:1fr}#mf #ca{width:120px}.x{padding-top:22px}h2.t{font-size:33px}.in{font-size:19px}.de{grid-template-columns:repeat(3,1fr);gap:8px 4px}.fa{grid-template-columns:110px 1fr;gap:16px;padding:16px}.fa h2{font-size:27px}.ok{padding:14px}.ok .an{font-size:22px;flex-basis:100%}.ok .bt{width:100%}}');
  var x=r.querySelector('.x'),D,P,C,sel=null,chg=false,etape=false,mel='',lettre=false,vue='g',psd=null,msg='';
  x.innerHTML='<div class="w"><p>Chargement…</p></div>';
  var want=new URLSearchParams(location.search).get('joueur');
  var eng=new Promise(function(ok){if(window.ELFCard)return ok();var s=document.createElement('script');s.src=B+'card/elf-card.js';s.onload=s.onerror=ok;document.head.appendChild(s)});
  function nm(p){return D.players[p]?D.players[p].name.split(', ').reverse().join(' '):''}
  function card(el,p,w){var sp=window.ELFCard&&D.players[p]&&ELFCard.season(D,p);if(sp&&el){var c=ELFCard.canvas(sp,w);c.setAttribute('aria-hidden','true');el.insertBefore(c,el.firstChild)}}
  function choix(){
    var L=P.favoris.map(function(f){return f.pid});if(sel&&L.indexOf(sel)<0)L=[sel].concat(L.slice(0,11));
    return'<h2 class="t">Qui sera le MVP de la J'+P.r+' ?</h2><p class="in">Ton joueur te rapporte sa note de la journée, et 5 points de plus s’il est le MVP. Pas deux journées de suite le même joueur. Tu as jusqu’à '+quand(P.lock)+'.'+'</p>'+
      '<div class="de" role="group" aria-label="Les favoris">'+L.map(function(p){return'<button type="button" class="pk" data-p="'+p+'" aria-pressed="'+(p===sel)+'" aria-label="'+esc(nm(p))+'"'+(P.pris[p]?' disabled':'')+'>'+(P.pris[p]?'<small>Déjà pris pour la J'+P.pris[p]+'</small>':'')+'</button>'}).join('')+'</div>'+
      '<div class="se"><label for="q">Un autre joueur ?</label><input id="q" type="search" autocomplete="off" placeholder="Son nom"><ul class="li" id="li"></ul></div>'+
      (sel?'<div class="ok"><p class="an">'+esc(nm(sel))+'<span>MVP de la J'+P.r+' ?</span></p><button type="button" class="bt" id="go">Valider mon prono</button></div>':'')+(msg?'<p class="er" role="alert">'+esc(msg)+'</p>':'')}
  function adresse(){
    return'<form class="fa" id="mf"><div id="ca"></div><div><h2>'+esc(nm(sel))+', MVP de la J'+P.r+' ?</h2><div class="se" style="margin:14px 0"><label for="ml">Ton adresse mail</label><input id="ml" type="email" autocomplete="email" inputmode="email" maxlength="120" required value="'+esc(mel)+'"></div>'+
      '<label class="ck"><input type="checkbox" id="nl"'+(lettre?' checked':'')+'><span>Je veux aussi recevoir la lettre du samedi</span></label>'+(msg?'<p class="er" role="alert">'+esc(msg)+'</p>':'')+
      '<div class="ro" style="margin-top:16px"><button type="submit" class="bt" id="go">Valider mon prono</button><button type="button" class="ln" id="rt">Changer de joueur</button></div>'+
      '<p class="pt">Ton adresse sert à retrouver ton compte. Elle n’apparaît jamais sur le site. <a href="https://www.euroleague-france.com/declaration-de-confidentialite-ue/" target="_blank" rel="noopener">Confidentialité</a></p></div></form>'}
  function envoi(b){b.disabled=true;var q={r:P.r,pid:sel};if(etape){q.mail=mel;q.news=lettre}
    post_('api/prono',q).then(function(j){if(j.error){msg=j.error;if(j.besoin==='mail')etape=true;else if(P.compte)etape=false;draw();return}
      if(j.dev){DEV=j.dev;LS.set('elf-dev',DEV);qd='&dev='+encodeURIComponent(DEV)}P=j;chg=etape=false;ident().then(function(){draw();page.scrollIntoView({block:'start'})})})}
  function fait(){var hors=!P.mine;
    return'<div class="fa"><div id="ca"></div><div><h2>'+(hors?'Les pronos de la J'+P.r+' sont fermés':'Ton MVP de la J'+P.r+' : '+esc(nm(P.mine)))+'</h2><p>'+(P.locked?'On attend la fin de la journée pour compter les points.':'C’est enregistré. Tu peux changer d’avis jusqu’à '+quand(P.lock)+'.')+'</p>'+
      (hors?'':'<div class="ro"><button type="button" class="bt" id="sh">Défier un ami</button>'+(P.locked?'':'<button type="button" class="ln" id="ch">Changer de joueur</button>')+'</div>'+
      '<form class="ps" id="pf"><label for="ps">Ton nom dans le classement</label><div><input id="ps" maxlength="20" autocomplete="nickname" value="'+esc(psd||'')+'"><button class="bt" type="submit">OK</button></div></form>')+(msg?'<p role="status" style="margin:10px 0 0">'+esc(msg)+'</p>':'')+'</div></div>'+
      (hors?'':'<p class="mu" style="margin-top:14px">Sur un autre appareil, remets la même adresse mail pour retrouver ton compte.</p>')+repart()}
  function repart(){var K=Object.keys(P.c||{}).sort(function(a,b){return P.c[b]-P.c[a]}).slice(0,5);if(!K.length)return'';
    return'<div class="pa"><h2>Qui a été choisi</h2><ul>'+K.map(function(p){return'<li>'+face(p,44)+'<span>'+esc(nm(p))+'</span><b>'+Math.round(100*P.c[p]/P.n)+' %</b></li>'}).join('')+'</ul></div>'}
  function tab(){
    return'<div class="bo" id="classement"><h2>Classement</h2>'+(C.rows.length?'<div class="tb" role="group" aria-label="Choisir le classement"><button type="button" data-v="g" aria-pressed="'+(vue==='g')+'">Général</button><button type="button" data-v="j" aria-pressed="'+(vue==='j')+'">J'+C.apres+'</button></div>'+table(C,vue==='j',10)+'<p class="mu" style="margin-top:10px">'+C.n+' joueur'+(C.n>1?'s':'')+' au classement.</p>':vide(P))+
      (P.precedent&&P.precedent.mvp.length?'<div class="re"><h3>MVP de la J'+P.precedent.r+'</h3><p>'+P.precedent.mvp.map(nm).map(esc).join(' et ')+', '+f1(P.precedent.note)+' sur 10.'+(P.precedent.pts!=null?' Ton joueur t’a rapporté '+pt(P.precedent.pts)+' points.':'')+'</p></div>':'')+'</div>'}
  function jours(){var L=P.journees;return L.length<2?'':'<div class="tb" role="group" aria-label="Choisir la journée">'+L.map(function(j){return'<button type="button" data-r="'+j.r+'" aria-pressed="'+(j.r===P.r)+'">J'+j.r+(j.locked?', fermée':j.mine?', prono fait':'')+'</button>'}).join('')+'</div>'}
  function $(s){return r.querySelector(s)}
  function draw(){
    if(!P.r){x.innerHTML='<div class="w"><h2 class="t">Le prono MVP revient à la prochaine journée</h2></div>';return}
    var ch=!P.locked&&(!P.mine||chg);
    x.innerHTML='<div class="w"><main'+(ch&&!etape?' class="ch"':'')+'>'+(ch&&etape?'':jours())+(ch?(etape?adresse():choix()):fait())+'</main><aside>'+tab()+'</aside></div>';msg='';
    if(ch&&etape){card($('#ca'),sel,220);
      $('#ml').oninput=function(){mel=this.value.trim()};$('#nl').onchange=function(){lettre=this.checked};
      $('#rt').onclick=function(){etape=false;draw()};$('#mf').onsubmit=function(e){e.preventDefault();envoi($('#go'))};
    }else if(ch){[].forEach.call(r.querySelectorAll('.pk'),function(b){card(b,b.dataset.p,190);b.onclick=function(){sel=b.dataset.p;draw();$('[data-p="'+sel+'"]').focus({preventScroll:true})}});
      var clubs={};D.fixtures.forEach(function(f){if(f[0]===P.r)clubs[f[2]]=clubs[f[3]]=1});
      var sans=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
      $('#q').oninput=function(){var q=sans(this.value.trim());$('#li').innerHTML=q.length<2?'':Object.keys(D.players).filter(function(p){return clubs[D.players[p].club]&&!P.pris[p]&&sans(nm(p)).indexOf(q)>=0}).slice(0,6).map(function(p){return'<li><button type="button" data-q="'+p+'">'+face(p,36)+'<span>'+esc(nm(p))+'</span><span class="mu">'+esc(NM[D.players[p].club]||'')+'</span></button></li>'}).join('')||'<li style="padding:12px">Aucun joueur de la journée à ce nom.</li>';
        [].forEach.call(r.querySelectorAll('[data-q]'),function(b){b.onclick=function(){sel=b.dataset.q;draw();$('#go').focus({preventScroll:true})}})};
      if($('#go'))$('#go').onclick=function(){if(P.compte){envoi(this);return}etape=true;draw();page.scrollIntoView({block:'start'});$('#ml').focus({preventScroll:true})};
    }else{
      if(P.mine)card($('#ca'),P.mine,220);else $('.fa').style.gridTemplateColumns='1fr';
      if($('#ch'))$('#ch').onclick=function(){chg=true;sel=P.mine;draw()};
      if($('#pf'))$('#pf').onsubmit=function(e){e.preventDefault();var v=$('#ps').value.trim();post_('api/scores',{pseudo:v}).then(function(j){if(j.error)msg=j.error;else{psd=j.pseudo;msg='C’est noté, '+psd+'.'}get('api/prono?classement=1'+qd).then(function(c){C=c}).catch(function(){}).then(draw)})};
      if($('#sh'))$('#sh').onclick=function(){partage(PAGE,'Mon MVP de la J'+P.r+' d’EuroLeague : '+nm(P.mine)+'. Et toi ?',this)};
    }
    [].forEach.call(r.querySelectorAll('[data-r]'),function(b){b.onclick=function(){var k=b.dataset.r;get('api/prono?r='+k+qd).then(function(j){P=j;sel=null;chg=false;draw();$('[data-r="'+k+'"]').focus({preventScroll:true})}).catch(function(){})}});
    [].forEach.call(r.querySelectorAll('[data-v]'),function(b){b.onclick=function(){vue=b.dataset.v;draw();$('[data-v="'+vue+'"]').focus({preventScroll:true})}});
  }
  function copie(t,b,ok){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent=ok},function(){prompt('Copie ce lien',t)})}
  function partage(u,t,b){if(navigator.share)navigator.share({text:t,url:u}).catch(function(){});else copie(t+' '+u,b,'Texte copié')}
  function ident(){return qd?get('api/scores?me=1'+qd).then(function(j){psd=j.pseudo}).catch(function(){}):Promise.resolve()}
  Promise.all([get('data.json'),get('api/prono?'+qd),get('api/prono?classement=1'+qd),ident(),eng]).then(function(a){D=a[0];P=a[1];C=a[2];
    if(want&&D.players[want]&&!P.pris[want]&&!P.locked){sel=want;if(P.mine&&P.mine!==want)chg=true}
    draw();if(location.hash==='#classement'){var t=$('#classement');if(t)t.scrollIntoView()}
  }).catch(function(e){console.error(e);x.innerHTML='<div class="w"><p>Le prono ne répond pas. Réessaie dans un instant.</p></div>'});
}
if(page)grande();else if(home)bande();else cote();
})();
