/* EuroLeague France - ameliorations des pages article (charge par Divi > Integration) */
/* prono MVP : accueil, articles et page /prono-mvp/ (voir elf-prono.js) */
(function(){if(!document.body.classList.contains('single-post')&&!document.getElementById('elf-home')&&!document.getElementById('elf-prono'))return;var s=document.createElement('script');s.src='https://note-des-joueurs.pages.dev/wp/elf-prono.js';s.async=true;document.head.appendChild(s)})();
(function(){
if(!document.body.classList.contains('single-post'))return;
if(!document.getElementById('elf-article-css')){var st=document.createElement('style');st.id='elf-article-css';st.textContent=".single-post .et_pb_image_0_tb_body{display:none!important}\n.elf-share{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;max-width:720px;margin:14px auto 22px;padding:12px 0;border-top:1px solid #D7E2EE;border-bottom:1px solid #D7E2EE}\n.elf-share__rt{font-size:15px;color:#55627E;margin-right:auto}\n.elf-share__b{display:inline-flex;align-items:center;height:38px;padding:0 14px;border-radius:8px;border:1px solid #D7E2EE;background:#fff;font-weight:600;font-size:14px;color:#0E1A3A!important;cursor:pointer;font-family:inherit}\n.elf-share__b:hover{border-color:#ED2939;color:#ED2939!important}\n.elf-notes{margin:8px 0 30px;padding:20px 22px;background:#fff;border:1px solid #D7E2EE;border-radius:12px;box-shadow:inset 0 4px #ED2939}\n.elf-notes__t{font-family:\"Saira Condensed\",\"Arial Narrow\",sans-serif!important;font-weight:800;font-size:19px;text-transform:uppercase;color:#0E1A3A;margin:0 0 12px}\n.elf-notes__r{display:flex;align-items:center;gap:12px;padding:6px 0;font-size:16px!important;line-height:1.3!important;color:#0E1A3A}\n.elf-notes__p{width:42px;height:42px;border-radius:50%;background:#E3EFF8;overflow:hidden;flex:none;display:flex;justify-content:center;align-items:flex-end}\n.elf-notes__p img{height:48px;width:auto;max-width:none}\n.elf-notes__n{flex:1;min-width:0}\n.elf-notes__n small{display:block;color:#55627E;font-size:13px}\n.elf-notes__v{font-family:\"Saira Condensed\",\"Arial Narrow\",sans-serif!important;font-weight:800;font-size:20px;background:#002395;color:#fff;padding:2px 10px;border-radius:6px}\n.elf-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:4px 0 6px}.elf-cards__i{display:block;width:160px;transition:transform .15s}.elf-cards__i:hover{transform:translateY(-4px)}.elf-cards__i canvas{display:block;width:160px!important;height:auto!important;filter:drop-shadow(0 10px 16px rgba(0,0,0,.3))}\n.elf-notes__more{display:inline-block;margin-top:10px;font-family:\"Saira Condensed\",\"Arial Narrow\",sans-serif!important;font-weight:700;font-size:15px;text-transform:uppercase;color:#002395!important}\n.single-post .et_pb_posts_nav{display:flex!important;gap:16px;flex-wrap:wrap;align-items:stretch}\n.single-post .et_pb_posts_nav>span{flex:1 1 300px;float:none!important;width:auto!important;margin:0!important;position:static!important;padding:0!important;text-align:left!important}\n.single-post .et_pb_posts_nav>span.nav-next{text-align:right!important}\n.single-post .et_pb_posts_nav a{position:relative!important;display:block!important;height:100%;box-sizing:border-box;padding:16px 18px!important;border:1px solid #D7E2EE!important;border-radius:12px!important;background:#fff!important;transform:none!important}\n.single-post .et_pb_posts_nav a::before,.single-post .et_pb_posts_nav a::after,.single-post .et_pb_posts_nav span::before,.single-post .et_pb_posts_nav span::after{display:none!important;content:none!important}\n.single-post .et_pb_posts_nav::before,.single-post .et_pb_posts_nav::after{display:none!important;content:none!important}\n.single-post .et_pb_posts_nav .meta-nav{display:none!important}\n.single-post .et_pb_posts_nav .nav-label{position:static!important;display:block!important;font-family:\"Source Sans 3\",system-ui,sans-serif!important;font-size:13px!important;font-weight:600!important;letter-spacing:0!important;text-transform:none!important;color:#55627E!important;margin:0!important;padding:0!important;border:0!important;background:none!important}\n.single-post .et_pb_posts_nav .elf-nav-t{display:block;font-family:\"Source Sans 3\",system-ui,sans-serif!important;font-weight:700;font-size:17px;line-height:1.3;letter-spacing:0;text-transform:none;color:#0E1A3A;margin-top:4px}\n.single-post .et_pb_posts_nav a:hover{border-color:#ED2939!important}\n.single-post .et_pb_blog_0_tb_body .column article:nth-child(n+2){display:none!important}\n.single-post .et_pb_text_1_tb_body h1,.single-post .et_pb_text_1_tb_body h2,.single-post .et_pb_text_1_tb_body h3,.single-post .et_pb_text_1_tb_body h4{font-family:\"Saira Condensed\",\"Arial Narrow\",sans-serif!important;font-weight:800!important;font-size:30px!important;text-transform:uppercase;color:#0E1A3A!important;display:flex;align-items:center;gap:10px}\n.single-post .et_pb_text_1_tb_body h1::before,.single-post .et_pb_text_1_tb_body h2::before,.single-post .et_pb_text_1_tb_body h3::before,.single-post .et_pb_text_1_tb_body h4::before{content:\"\";width:12px;height:12px;background:#ED2939;flex:none}";document.head.appendChild(st);}
var B='https://note-des-joueurs.pages.dev/';
var EP=null;function loadEngine(){return EP||(EP=new Promise(function(ok){if(window.ELFCard)return ok();var sc=document.createElement('script');sc.src=B+'card/elf-card.js';sc.onload=ok;sc.onerror=ok;document.head.appendChild(sc)}))}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function run(){
var content=document.querySelector('.et_pb_post_content_0_tb_body');
var by=document.querySelector('.et_pb_blurb_0_tb_body');
/* 1. Temps de lecture + partage */
if(by&&!document.querySelector('.elf-share')){
var url=location.href.split('#')[0];
var title=(document.querySelector('h1.entry-title')||{}).textContent||document.title;
var words=content?content.innerText.trim().split(/\s+/).length:0;
var mins=Math.max(1,Math.round(words/220));
var e=encodeURIComponent;
var bar=document.createElement('div');bar.className='elf-share';
bar.innerHTML='<span class="elf-share__rt">'+mins+' min de lecture</span>'+
'<a class="elf-share__b" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url='+e(url)+'&text='+e(title)+'">X</a>'+
'<a class="elf-share__b" target="_blank" rel="noopener" href="https://wa.me/?text='+e(title+' '+url)+'">WhatsApp</a>'+
'<a class="elf-share__b" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u='+e(url)+'">Facebook</a>'+
'<button type="button" class="elf-share__b elf-copy">Copier le lien</button>';
by.parentNode.insertBefore(bar,by.nextSibling);
bar.querySelector('.elf-copy').addEventListener('click',function(){var b=this;try{navigator.clipboard.writeText(url).then(function(){b.textContent='Lien copié';setTimeout(function(){b.textContent='Copier le lien'},2000)})}catch(x){}});
}
/* 2. Titres article precedent / suivant */
document.querySelectorAll('.et_pb_posts_nav a[href]').forEach(function(a){
if(a.querySelector('.elf-nav-t'))return;
var m=a.getAttribute('href').match(/\/([^\/]+)\/?$/);if(!m)return;
fetch('/wp-json/wp/v2/posts?_fields=title&slug='+encodeURIComponent(m[1])).then(function(r){return r.json()}).then(function(j){
if(!j||!j[0])return;var t=document.createElement('span');t.className='elf-nav-t';t.innerHTML=j[0].title.rendered;var l=a.querySelector('.nav-label');if(l)l.textContent=(a.getAttribute('rel')==='prev'?'← Article précédent':'Article suivant →');a.appendChild(t)}).catch(function(){})});
/* 3. A lire aussi : 3 articles */
var rt=document.querySelector('.et_pb_text_1_tb_body');
if(rt){var h=rt.querySelector('h1,h2,h3,h4,p');if(h&&/pourriez aussi aimer/i.test(h.textContent))h.textContent='À lire aussi';}
/* 4. Encadre : notes des joueurs cites */
if(!content||document.querySelector('.elf-notes'))return;
var txt=content.innerText;
fetch(B+'data.json',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(D){
var found=[];
Object.keys(D.players).forEach(function(pid){
var nm=D.players[pid].name.split(', ');if(nm.length<2)return;
var full=nm[1]+' '+nm[0];var at=txt.indexOf(full);
if(at>-1)found.push({pid:pid,full:full,at:at,club:D.players[pid].club});});
if(!found.length)return;
found.sort(function(a,b){return a.at-b.at});found=found.slice(0,4);
var ids={};found.forEach(function(f){ids[f.pid]={s:0,n:0}});
D.notes.forEach(function(r){if(ids[r[0]]){ids[r[0]].s+=r[6];ids[r[0]].n++}});
found=found.filter(function(f){return ids[f.pid].n>0});
if(!found.length)return;
var box=document.createElement('aside');box.className='elf-notes';
box.innerHTML='<div class="elf-notes__t">Les joueurs cités, par EuroLeague France</div><div class="elf-cards"></div><a class="elf-notes__more" href="/notes-des-joueurs/">Voir toutes les notes →</a>';
var grid=box.querySelector('.elf-cards');
loadEngine().then(function(){found.forEach(function(f){var sp=ELFCard.season(D,f.pid);if(!sp)return;var a=document.createElement('a');a.href='/notes-des-joueurs/';a.className='elf-cards__i';a.title=f.full;a.appendChild(ELFCard.canvas(sp,160));grid.appendChild(a)})});
var ps=content.querySelectorAll('p');var anchor=ps[Math.min(2,ps.length-1)];
if(anchor)anchor.parentNode.insertBefore(box,anchor.nextSibling);else content.appendChild(box);
}).catch(function(){});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();
