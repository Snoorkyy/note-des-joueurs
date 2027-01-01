/* EuroLeague France : accueil « La Une ».
   La page WordPress contient la liste des derniers articles (module Blog, classe elf-src) et <div id="elf-home">.
   Ce script met en page les articles et remplit les blocs vivants :
   cartes et notes, resultats, classement (data.json), Fantasy (fantasy_team.json), emission (dernier article de la categorie Emissions). */
(function(){
var root=document.getElementById('elf-home');if(!root||root.dataset.ok)return;root.dataset.ok=1;
var B='https://note-des-joueurs.pages.dev/',S='https://www.euroleague-france.com/';
var U={notes:S+'notes-des-joueurs/',fantasy:S+'fantasy-challenge/',emissions:S+'emissions-youtube/',articles:S+'tous-les-articles-podcasts/'};
var NM={OLY:'Olympiacos',ULK:'Fenerbahçe',PAM:'Valence',DUB:'Dubaï',PAN:'Panathinaïkos',RED:'Étoile Rouge',PAR:'Partizan',VIR:'Virtus',HTA:'Hapoël',TEL:'Maccabi',BAS:'Baskonia',ZAL:'Zalgiris',MAD:'Real Madrid',ASV:'LDLC ASVEL',PRS:'Paris',BAR:'Barcelone',BES:'Besiktas',IST:'Efes',MIL:'Milan',MUN:'Bayern'};
var FR={ASV:1,PRS:1};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(u){return fetch(u).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})}
function f1(n){return(Math.round(n*10)/10).toFixed(1).replace('.',',')}
function nbsp(s){return s.replace(/ ([?!:;»])/g,'\u00a0$1').replace(/« /g,'«\u00a0').replace(/(\d)-(?=\d)/g,'$1\u2011')}
function logo(c){return'<img class="lg" src="'+B+'logos-c/'+(c==='ASV'?'ASV_w':c)+'.webp" alt="" width="26" height="26" loading="lazy">'}
function day(d){return new Intl.DateTimeFormat('fr-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
function $(s,c){return(c||root).querySelector(s)}
function noEmoji(s){return String(s||'').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D]/gu,'').trim()}

root.innerHTML='<div class="w une"></div>'+
'<section class="notes" aria-label="Les notes"><div class="w"><div class="nt"><h2 data-t></h2><p data-p></p><div class="sw" role="group" aria-label="Choisir les notes" hidden><button type="button" data-m="top" aria-pressed="true">Le top</button><button type="button" data-m="fr" aria-pressed="false">Les Français</button></div><a class="bt" href="'+U.notes+'">Toutes les notes</a></div><div class="deck"></div></div></section>'+
'<div class="w emi"></div>'+
'<div class="w bas"><div class="duo" data-v="res"><div class="tabs" role="group" aria-label="Choisir"><button type="button" data-v="res" aria-pressed="true">Matchs</button><button type="button" data-v="cla" aria-pressed="false">Classement</button></div><section class="bl res"><div class="hd"><h2>Résultats</h2><span class="jr" role="group" aria-label="Choisir la journée" data-r></span></div><div data-c></div></section><section class="bl cla"><div class="hd"><h2>Classement</h2><span data-r></span></div><div data-c></div></section></div><section class="bl fan"><div class="hd"><h2>Fantasy</h2><a href="'+U.fantasy+'">Jouer</a></div><div data-c></div></section></div>';

/* 1. Articles : lus dans la page, donc presents aussi pour Google */
var CFG=null,cfgP=get(B+'wp/home.json').catch(function(){return{}});
var arts=[].map.call(document.querySelectorAll('.elf-src article'),function(a){
  var l=a.querySelector('.entry-title a'),i=a.querySelector('img');if(!l)return null;
  var src=i?(i.getAttribute('src')||''):'';if(/^data:/.test(src)&&i.dataset.src)src=i.dataset.src;
  return{id:(a.id||'').replace('post-',''),url:l.href,t:l.textContent.trim(),img:src.replace(/-\d+x\d+(?=\.\w+$)/,''),emi:a.classList.contains('category-emissions')}
}).filter(Boolean);
function split(t){var i=t.indexOf(' : ');if(t.length>55&&i>=18)return[t.slice(0,i),t.slice(i+3)];return[t,'']}
function tile(a,big){
  var c=(CFG.articles||{})[a.id]||{},p=c.t?[c.t,'']:split(a.t),src=c.img?B+'wp/home/'+c.img+'.webp':a.img,zoom=!c.img&&/\/une_[^\/]+$/.test(a.img);
  var sub=p[1]?p[1].charAt(0).toUpperCase()+p[1].slice(1):'';
  return'<a class="ar'+(big?' big':'')+(p[0].length>44?' long':'')+'" href="'+esc(a.url)+'"><img class="'+(zoom?'zoom':'')+'" src="'+esc(src)+'" alt="" '+(big?'fetchpriority="high"':'loading="lazy"')+' style="object-position:'+(c.x==null?50:c.x)+'% '+(c.y==null?20:c.y)+'%"><span class="tx"><h2>'+esc(nbsp(p[0]))+(sub&&!big?'<span class="vh"> : '+esc(p[1])+'</span>':'')+'</h2>'+(sub&&big?'<p>'+esc(nbsp(sub))+'</p>':'')+'</span></a>';
}
cfgP.then(function(c){CFG=c||{};
  var L=arts.filter(function(a){return!a.emi}).slice(0,3);if(!L.length)L=arts.slice(0,3);
  $('.une').innerHTML=(L[0]?tile(L[0],1):'')+'<div class="pt">'+L.slice(1).map(function(a){return tile(a)}).join('')+'</div>';
  /* 2. Emission : dernier article de la categorie ; sinon derniere video */
  var E=arts.filter(function(a){return a.emi})[0];
  var P=E?Promise.resolve(E):get(S+'wp-json/wp/v2/posts?categories=30&per_page=1&_embed=wp:featuredmedia').then(function(r){var p=r[0],d=document.createElement('textarea');d.innerHTML=p.title.rendered;return{id:String(p.id),url:p.link,t:d.value,img:(((p._embedded||{})['wp:featuredmedia']||[])[0]||{}).source_url||''}});
  P.then(function(e){var ec=(CFG.emission||{})[e.id]||{},q=ec.q;if(ec.img)e.img=B+'wp/home/'+ec.img+'.webp';if(!q){var i=e.t.indexOf('?');q=i>8?e.t.slice(0,i+1):split(e.t)[0]}
    $('.emi').innerHTML='<a class="bd" href="'+esc(e.url)+'"><img src="'+esc(e.img)+'" alt="" loading="lazy"><span class="q"><span>Final4Four, l’émission</span><strong>'+esc(nbsp(q))+'</strong></span><span class="bt"><svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1 L15 9 L1 17 Z"></path></svg>Regarder le débat</span></a>';
  }).catch(function(){$('.emi').remove()});
});

/* 3. Notes, resultats, classement */
get(B+'data.json').then(function(D){
  var RD={},last=0;D.matches.forEach(function(m){if(m.hs!=null){RD[m.id]=m.round;if(m.round>last)last=m.round}});
  var N=D.notes.filter(function(n){return RD[n[1]]===last}).sort(function(a,b){return b[6]-a[6]||b[4]-a[4]}),F=D.fr||[];
  var set={top:N.filter(function(n){return n[3]>=15}).slice(0,5),fr:N.filter(function(n){return F.indexOf(n[0])>=0}).slice(0,5)};
  var ord=last+(last===1?'re':'e');
  function show(k){var L=set[k],n=L[0];if(!n)return;
    var ln=(D.players[n[0]].name||'').split(',')[0];
    $('[data-t]').textContent=f1(n[6])+' pour '+ln;
    $('[data-p]').textContent=k==='top'?'Les meilleures notes de la '+ord+' journée.':'Les Français de la '+ord+' journée.';
    var dk=$('.deck');dk.innerHTML='';
    L.forEach(function(r,i){var a=document.createElement('a');a.href=U.notes;a.className='cd'+(i?'':' un');var p=D.players[r[0]].name.split(', ');a.setAttribute('aria-label',(p[1]?p[1]+' ':'')+p[0]+', note '+f1(r[6]));var c=ELFCard.canvas(ELFCard.match(D,r),i?174:208);c.setAttribute('aria-hidden','true');a.appendChild(c);dk.appendChild(a)});
    [].forEach.call(root.querySelectorAll('.sw button'),function(b){b.setAttribute('aria-pressed',b.dataset.m===k?'true':'false')});
  }
  if(set.fr.length>1){$('.sw').hidden=false;$('.sw').addEventListener('click',function(e){var b=e.target.closest('button');if(b)show(b.dataset.m)})}
  var s=document.createElement('script');s.src=B+'card/elf-card.js';s.onload=function(){show('top')};s.onerror=function(){$('.notes').remove()};if(window.ELFCard)show('top');else document.head.appendChild(s);

  var played=D.matches.filter(function(m){return m.round===last&&m.hs!=null}).map(function(m){return{d:m.date,h:m.home,a:m.away,hs:m.hs,as:m.as}});
  var has={};played.forEach(function(m){has[m.h+m.a]=1});
  var next=(D.fixtures||[]).filter(function(f){return f[0]===last&&!has[f[2]+f[3]]}).map(up);
  function up(f){return{d:f[1],h:f[2],a:f[3],t:f[4]||''}}
  function seq(a,b){return(a.d+(a.t||'99')).localeCompare(b.d+(b.t||'99'))}
  /* journee suivante : date, heure de Paris (fixtures[4], posee par robot/run.py) */
  var nr=(D.fixtures||[]).reduce(function(x,f){return f[0]>last&&(!x||f[0]<x)?f[0]:x},0);
  var then=(D.fixtures||[]).filter(function(f){return f[0]===nr}).map(up).sort(seq);
  var now=new Date(),t0=day(now),t1=day(new Date(now.getTime()+864e5));
  function when(d){if(d===t0)return'Ce soir';if(d===t1)return'Demain';if(d<t0)return'À venir';return new Intl.DateTimeFormat('fr-FR',{weekday:'short',day:'numeric'}).format(new Date(d+'T12:00:00Z'))}
  function hr(t){var p=t.split(':');return(+p[0])+' h'+(p[1]==='00'?'':' '+p[1])}
  function jour(d){var s=d===t0?'Aujourd’hui':d===t1?'Demain':new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'}).format(new Date(d+'T12:00:00Z'));return'<p class="dy">'+s.charAt(0).toUpperCase()+s.slice(1)+'</p>'}
  function row(m){var w=m.hs!=null,x=w&&m.hs>m.as;
    return'<div class="mt'+(FR[m.h]||FR[m.a]?' fr':'')+'"><span class="'+(w&&!x?'lo':'')+'">'+logo(m.h)+esc(NM[m.h]||m.h)+'</span><b>'+(w?'<i class="'+(x?'':'lo')+'">'+m.hs+'</i> - <i class="'+(x?'lo':'')+'">'+m.as+'</i>':(m.g&&m.t?hr(m.t):when(m.d)+(m.t?' '+hr(m.t):'')))+'</b><span class="'+(w&&x?'lo':'')+'">'+esc(NM[m.a]||m.a)+logo(m.a)+'</span></div>'}
  /* les resultats restent affiches jusqu'au lendemain du dernier match, puis place aux prochains matchs */
  var fin=played.reduce(function(x,m){return m.d>x?m.d:x},''),y=day(new Date(now.getTime()-864e5));
  function mts(k){var n=k===nr,j='';
    $('.res h2').textContent=n?'Prochains matchs':'Résultats';
    $('.res [data-c]').innerHTML=n?then.map(function(m){var h=m.d!==j?jour(j=m.d):'';m.g=1;return h+row(m)}).join(''):played.concat(next.sort(seq)).slice(0,10).map(row).join('');
    $('.res [data-r]').innerHTML=[last,nr].filter(Boolean).map(function(r){return'<button type="button" data-j="'+r+'" aria-label="'+(r===nr?'Prochains matchs, journée ':'Résultats, journée ')+r+'" aria-pressed="'+(r===k)+'">J'+r+'</button>'}).join('')}
  $('.res [data-r]').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var k=+b.dataset.j;mts(k);$('.res [data-j="'+k+'"]').focus()});
  mts(nr&&!next.length&&fin<y?nr:last);
  var R=((D.standings||{}).rows||[]).slice(0,10);
  $('.cla [data-r]').textContent='V-D, écart';
  $('.cla [data-c]').innerHTML='<table><caption class="vh">Classement de l’EuroLeague, dix premiers</caption><tbody>'+R.map(function(r){return'<tr class="'+(r[0]===7?'cut ':'')+(FR[r[1]]?'fr':'')+'"><td>'+r[0]+'</td><th scope="row"><span>'+logo(r[1])+esc(NM[r[1]]||r[1])+'</span></th><td>'+r[3]+'-'+r[4]+'</td><td>'+esc(r[5])+'</td></tr>'}).join('')+'</tbody></table>';
}).catch(function(e){console.error(e);['.notes','.duo'].forEach(function(s){var x=$(s);if(x)x.remove()})});
$('.tabs').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;$('.duo').dataset.v=b.dataset.v;[].forEach.call($('.tabs').children,function(x){x.setAttribute('aria-pressed',x===b?'true':'false')})});

/* 4. Fantasy : cinq de la meilleure equipe de la derniere journee, dispose comme dans le jeu */
get(B+'fantasy_team.json').then(function(T){
  var five=T.players.filter(function(p){return p.slot<=5}),g={C:[],F:[],G:[]};
  five.forEach(function(p){(g[p.pos.charAt(0)]||g.F).push(p)});
  var X={1:[50],2:[34,66],3:[18,50,82]},XF={1:[50],2:[18,82],3:[18,50,82]};
  function pl(p,x,y){return'<div class="pl" style="left:'+x+'%;top:'+y+'px"><span class="ph">'+(p.id?'<img src="'+B+'photos-hd/'+p.id+'.webp" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>'+(p.cap?'<span class="cp" title="Capitaine">C</span>':'')+'<span class="nm">'+esc(p.n)+'<br><i>'+f1(p.pts*(p.cap?2:1))+'</i></span></div>'}
  var h='';[['C',4,X],['F',108,XF],['G',212,X]].forEach(function(r){var L=g[r[0]],xs=r[2][L.length]||[];L.forEach(function(p,i){if(xs[i]!=null)h+=pl(p,xs[i],r[1])})});
  $('.fan [data-c]').innerHTML='<p>Équipe de la J'+T.round+'\u00a0: '+esc(noEmoji(T.team)||T.team)+', '+f1(T.pts)+'\u00a0points</p><div class="ct"><svg viewBox="0 0 400 330" preserveAspectRatio="none" aria-hidden="true"><path d="M76 4H324L396 326H4Z" fill="#7D4FE0"/><path d="M117 4L73 326H143L158 4ZM200 4V326H262L241 4ZM283 4L330 326H396L324 4Z" fill="#8658E8"/><g fill="none" stroke="#D9C8FF" stroke-width="2.5" stroke-opacity=".75"><path d="M76 4H324L396 326H4Z"/><path d="M90 4L84 42C96 176 304 176 316 42L310 4"/><path d="M158 4L146 108H254L242 4"/><path d="M152 108C156 142 244 142 248 108"/><path d="M138 326C146 268 254 268 262 326"/></g></svg>'+h+'</div>';
}).catch(function(){var x=$('.fan');if(x)x.remove()});
})();
