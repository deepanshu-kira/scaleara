(function(){
var D=document,H=D.documentElement,fine=matchMedia('(pointer:fine)').matches,rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
H.classList.add('js');
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
/* contact + social settings from the admin panel (cached for instant paint) */
function apply(s){
  if(!s)return;window.SA=s;
  var wa='https://wa.me/'+s.whatsapp+(s.waMessage?'?text='+encodeURIComponent(s.waMessage):'');
  D.querySelectorAll('a[href^="https://wa.me/"]').forEach(function(a){a.href=wa;});
  D.querySelectorAll('a[href^="mailto:"]').forEach(function(a){a.href='mailto:'+s.email;if(a.textContent.indexOf('@')>-1)a.textContent=s.email;});
  var w=D.querySelector('.wa');if(w)w.style.display=s.waFloat?'':'none';
  var d=D.querySelector('.direct');
  if(d){Array.prototype.slice.call(d.children,2).forEach(function(l){l.remove();});
    s.socials.forEach(function(x){var l=D.createElement('li');l.innerHTML='<span>'+esc(x.label)+'</span><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+'</a>';d.appendChild(l);});}
  var fb=Array.prototype.find.call(D.querySelectorAll('footer b'),function(b){return(b.dataset.en||b.textContent).trim()==='Follow';});
  if(fb){var c=fb.parentNode;Array.prototype.slice.call(c.querySelectorAll('a')).forEach(function(a){a.remove();});
    s.socials.forEach(function(x){var a=D.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener';a.textContent=x.label;c.appendChild(a);});c.style.display=s.socials.length?'':'none';}
}
try{apply(JSON.parse(localStorage.getItem('sa_set')));}catch(_){}
fetch('/api/settings').then(function(r){return r.ok?r.json():null;}).then(function(s){if(s){try{localStorage.setItem('sa_set',JSON.stringify(s));}catch(_){}apply(s);}}).catch(function(){});

/* menu: lock page scroll, stagger links */
var nv=D.getElementById('nav');
if(nv){nv.querySelectorAll('a').forEach(function(a,i){a.style.setProperty('--i',i);});
  new MutationObserver(function(){H.classList.toggle('lock',nv.classList.contains('open'));}).observe(nv,{attributes:true,attributeFilter:['class']});}

var hero=D.querySelector('.hero'),steps=D.querySelector('.steps');
function clamp(v){return Math.min(1,Math.max(0,v));}
function onS(){
  var m=H.scrollHeight-innerHeight;H.style.setProperty('--sp',m>0?scrollY/m:0);
  if(hero){var r=hero.getBoundingClientRect();H.style.setProperty('--hp',clamp(-r.top/r.height));}
  if(steps){var b=steps.getBoundingClientRect();steps.style.setProperty('--p',clamp((innerHeight*.7-b.top)/b.height));}
}
addEventListener('scroll',onS,{passive:true});onS();
if(!hero)return;

/* services rows light up when they cross the middle of the screen */
if('IntersectionObserver' in window){
  var ro=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('on',e.isIntersecting);});},{rootMargin:'-42% 0px -42% 0px'});
  D.querySelectorAll('.svc article').forEach(function(a){ro.observe(a);});
}
if(rm)return;

/* headings: words rise out of a mask (Hindi-aware) */
var heads=D.querySelectorAll('.hero h1,section h2');
function split(h){var t=h.textContent.trim();if(!h.dataset.sen)h.dataset.sen=h.dataset.en||t;h.setAttribute('aria-label',t);
  h.innerHTML=t.split(/\s+/).map(function(w,i){return '<span class="w" aria-hidden="true"><span style="--i:'+i+'">'+esc(w)+'</span></span>';}).join(' ');}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.35});
heads.forEach(function(h){split(h);io.observe(h);});
var old=window.setLang;
if(old)window.setLang=function(l){
  heads.forEach(function(h){var s=h.dataset.sen;h.textContent=(l==='hi'&&window.HI&&HI[s])||s;});
  old(l);heads.forEach(function(h){split(h);h.classList.add('in');});};

/* marquee that speeds up and leans with scroll */
var tr=D.querySelector('.trust');
if(tr){var items=['Websites','Social media','SEO','Marketplaces','NFC tags','Shop solutions'],h='',k;
  for(k=0;k<4;k++)items.forEach(function(x){h+='<span>'+x+'</span><i></i>';});
  var m=D.createElement('div');m.className='mq';m.setAttribute('aria-hidden','true');m.innerHTML='<div class="mq-t">'+h+'</div>';
  tr.parentNode.parentNode.insertBefore(m,tr.parentNode);
  var t=m.firstChild,x=0,v=0,last=scrollY,seen=true;
  new IntersectionObserver(function(e){seen=e[0].isIntersecting;}).observe(m);
  (function loop(){var d=scrollY-last;last=scrollY;v+=(d-v)*.1;
    if(seen){var w=t.scrollWidth/2;x-=.6+v*.3;if(-x>=w)x+=w;if(x>0)x-=w;t.style.transform='translate3d('+x+'px,0,0) skewX('+Math.max(-12,Math.min(12,-v*.35))+'deg)';}
    requestAnimationFrame(loop);})();
}

/* desktop: soft cursor glow + magnetic buttons */
if(fine){var g=D.createElement('div');g.className='glow';D.body.appendChild(g);
  addEventListener('pointermove',function(e){g.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';},{passive:true});
  D.addEventListener('pointermove',function(e){var b=e.target.closest&&e.target.closest('.btn');if(!b)return;var r=b.getBoundingClientRect();b.style.transform='translate('+(e.clientX-r.left-r.width/2)*.2+'px,'+(e.clientY-r.top-r.height/2)*.3+'px)';});
  D.addEventListener('pointerout',function(e){var b=e.target.closest&&e.target.closest('.btn');if(b)b.style.transform='';});}
})();
