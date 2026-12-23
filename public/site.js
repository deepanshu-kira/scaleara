(function(){
var D=document,H=D.documentElement,fine=matchMedia('(pointer:fine)').matches,rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
H.classList.add('js');
var SITE=window.SITE||(window.SITE=fetch('/api/site').then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}));
/* mobile action dock */
if(D.querySelector('.hero')){var dk=D.createElement('div');dk.className='dock';dk.innerHTML='<a class="dw" href="https://wa.me/918887730348">WhatsApp</a><a href="#contact">Send enquiry</a><a href="mailto:scaleara@gmail.com">Email</a>';D.body.appendChild(dk);
  new IntersectionObserver(function(e){dk.classList.toggle('show',!e[0].isIntersecting);}).observe(D.querySelector('.hero'));
  new IntersectionObserver(function(e){dk.classList.toggle('away',e[0].isIntersecting);},{threshold:.2}).observe(D.getElementById('contact'));}
/* plan buttons pre-fill the enquiry form */
D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.plan a[href="#contact"]');if(!a)return;var n=a.closest('.plan').querySelector('h3').textContent.trim(),m=D.getElementById('m');
  if(m&&!m.value)m.value="I am interested in the "+n+" plan.";});
/* client reviews added from the admin panel */
SITE.then(function(s){return s&&s.reviews;}).then(function(l){var q=D.querySelector('#reviews .quotes');if(!l||!l.length||!q)return;
  q.innerHTML=l.map(function(x){var n=Math.min(5,Math.max(1,parseInt(x.rating,10)||5));return '<blockquote><span class="stars" role="img" aria-label="'+n+' out of 5 stars">'+'\u2605'.repeat(n)+'\u2606'.repeat(5-n)+'</span>'+esc(x.quote)+'<cite>'+esc(x.name)+(x.business?', '+esc(x.business):'')+'</cite></blockquote>';}).join('');D.body.classList.add('has-reviews');}).catch(function(){});
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
/* contact + social settings from the admin panel (cached for instant paint) */
function apply(s){
  if(!s)return;window.SA=s;
  var dw=D.querySelector('.dock .dw');if(dw)dw.style.display=s.waFloat?'':'none';
  function vcf(s){return URL.createObjectURL(new Blob(['BEGIN:VCARD','VERSION:3.0','FN:ScaleAra','ORG:ScaleAra','TEL;TYPE=CELL:+'+s.whatsapp,'EMAIL:'+s.email,'URL:'+location.origin,'END:VCARD'].join('\r\n'),{type:'text/vcard'}));}
  var wa='https://wa.me/'+s.whatsapp+(s.waMessage?'?text='+encodeURIComponent(s.waMessage):'');
  D.querySelectorAll('a[href^="https://wa.me/"]').forEach(function(a){a.href=wa;});
  D.querySelectorAll('a[href^="mailto:"]').forEach(function(a){a.href='mailto:'+s.email;if(a.textContent.indexOf('@')>-1)a.textContent=s.email;});
  var w=D.querySelector('.wa');if(w)w.style.display=s.waFloat?'':'none';
  var d=D.querySelector('.direct');
  if(d){Array.prototype.slice.call(d.children,2).forEach(function(l){l.remove();});
    s.socials.forEach(function(x){var l=D.createElement('li');l.innerHTML='<span>'+esc(x.label)+'</span><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+'</a>';d.appendChild(l);});var vl=D.createElement('li');vl.innerHTML='<span>Contact card</span><a href="'+vcf(s)+'" download="ScaleAra.vcf">Save to phone</a>';d.appendChild(vl);}
  if(window.lang==='hi'&&window.setLang)setTimeout(function(){setLang('hi');},0);
  var fb=Array.prototype.find.call(D.querySelectorAll('footer b'),function(b){return(b.dataset.en||b.textContent).trim()==='Follow';});
  if(fb){var c=fb.parentNode;Array.prototype.slice.call(c.querySelectorAll('a')).forEach(function(a){a.remove();});
    s.socials.forEach(function(x){var a=D.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener';a.textContent=x.label;c.appendChild(a);});c.style.display=s.socials.length?'':'none';}
}
try{apply(JSON.parse(localStorage.getItem('sa_set')));}catch(_){}
SITE.then(function(s){s=s&&s.settings;if(s){try{localStorage.setItem('sa_set',JSON.stringify(s));}catch(_){}apply(s);}}).catch(function(){});

/* give links and images a title for SEO tools and tooltips */
function tt(){D.querySelectorAll('a:not([title])').forEach(function(a){var t=(a.getAttribute('aria-label')||a.textContent||'').trim().replace(/\s+/g,' ');if(t)a.title=t.slice(0,80);});
  D.querySelectorAll('img:not([title])').forEach(function(i){var c=i.closest&&i.closest('.wk'),t=i.alt||(c&&c.querySelector('h3')?c.querySelector('h3').textContent:'');if(t)i.title=t;});}
addEventListener('load',tt);SITE.then(function(){setTimeout(tt,500);});
/* spam check (Cloudflare Turnstile) when keys are set */
SITE.then(function(s){if(!s||!s.turnstile)return;
  window.saTS=function(){D.querySelectorAll('#lead,#ord-form,#rv-form,#ld-form').forEach(function(f){var w=D.createElement('div');w.className='full';f.insertBefore(w,f.querySelector('#lead-msg,#ord-msg,#rv-msg,#ld-msg'));
    var id=turnstile.render(w,{sitekey:s.turnstile,theme:'dark'});f.addEventListener('submit',function(){setTimeout(function(){turnstile.reset(id);},3000);});});};
  var sc=D.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=saTS';sc.async=true;D.head.appendChild(sc);});
/* weekly lucky draw promo on the home page (filled from /api/luckydraw) */
var dp=D.getElementById('draw');
if(dp){fetch('/api/luckydraw').then(function(r){return r.ok?r.json():null;}).then(function(s){if(!s||!s.on)return;dp.hidden=false;
  var a=D.getElementById('dp-prize'),n=D.getElementById('dp-n'),c=D.getElementById('dp-cd'),w=D.getElementById('dp-win');
  if(a)a.textContent=s.prize;if(n)n.textContent=s.entries;
  if(w&&s.winners&&s.winners.length){var x=s.winners[0];w.textContent='Last winner: '+x.name+(x.biz?', '+x.biz:'');}
  function t(){if(!c)return;var left=s.closesAt-(s.now+(Date.now()-t0));if(left<=0){c.textContent='Drawing soon';return;}var d=Math.floor(left/864e5),h=Math.floor(left%864e5/36e5),m=Math.floor(left%36e5/6e4);c.textContent=(d?d+'d ':'')+h+'h '+m+'m';}
  var t0=Date.now();t();setInterval(t,30000);tt();}).catch(function(){});}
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
/* plan finder + centred popular plan on mobile */
var pls=D.getElementById('plans');
function mid(c,p){if(c.scrollWidth>c.clientWidth)c.scrollTo({left:p.offsetLeft-(c.clientWidth-p.clientWidth)/2,behavior:'smooth'});}
if(pls){new MutationObserver(function(){var h=pls.querySelector('.hot');if(h)pls.scrollLeft=h.offsetLeft-(pls.clientWidth-h.clientWidth)/2;}).observe(pls,{childList:true});
  var ph=D.querySelector('#pricing .wrap h2');
  if(ph){var pf=D.createElement('div'),Q=[['Just want to see a sample','demo'],['A website for my shop','starter'],['Website, social media and marketplaces','growth'],['Billing, stock and inventory software','software'],['More than one business','ultra'],['Online and offline shop','custom'],['Tap-to-open NFC tags','nfc']];
    pf.className='pf';pf.innerHTML='<p>Not sure which plan fits? Pick what sounds like you.</p><div>'+Q.map(function(q){return '<button type="button" data-k="'+q[1]+'">'+q[0]+'</button>';}).join('')+'</div>';
    ph.parentNode.insertBefore(pf,ph.nextSibling);
    pf.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
      pf.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});
      var pl=Array.prototype.find.call(pls.querySelectorAll('.plan'),function(p){return p.querySelector('h3').textContent.toLowerCase().indexOf(b.dataset.k)>-1;});
      if(!pl)return;pls.querySelectorAll('.pick').forEach(function(p){p.classList.remove('pick');});pl.classList.add('pick');
      mid(pls,pl);pl.scrollIntoView({behavior:'smooth',block:'center'});});}}
var wl=D.getElementById('work-list'),SH={'itraveda':['https://itravedafragrance.in/img/p-78ed9a32-29bc-4a4b-8b76-b688384791ec-sm.webp', 'https://itravedafragrance.in/img/p-2d906525-9898-46ad-8936-0377a9d8d850-sm.webp', 'https://itravedafragrance.in/img/p-1e9d7e92-cd6d-4aeb-a8ed-4b4000b2048a-sm.webp', 'https://itravedafragrance.in/img/p-6dc71767-15d5-4c4b-bd52-15f2c5918ca5-sm.webp'],'hotel kathauta view':['https://hotelkathautaview.com/assets/hotel-front.jpg']};
function mock(s,t){var h=0,i;for(i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%360;s.style.setProperty('--h',h);s.innerHTML='<div class="mock"><b><i></i><i></i><i></i></b><span>'+esc(t)+'</span></div>';}
function fill(){wl.querySelectorAll('.shot').forEach(function(s){if(s.querySelector('img,.mock'))return;var t=(s.parentNode.querySelector('h3')||{}).textContent||'',L=SH[t.toLowerCase().trim()];
  if(!L)return mock(s,t);
  s.classList.add('pics');s.innerHTML=L.map(function(u){return '<img src="'+u+'" alt="" loading="lazy">';}).join('');
  s.addEventListener('error',function(e){if(e.target.tagName==='IMG'){e.target.remove();if(!s.querySelector('img'))mock(s,t);}},true);});}
if(wl){fill();new MutationObserver(fill).observe(wl,{childList:true});}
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
  D.addEventListener('pointermove',function(e){var p=e.target.closest&&e.target.closest('.plan');if(!p)return;var r=p.getBoundingClientRect();p.style.setProperty('--mx',(e.clientX-r.left)+'px');p.style.setProperty('--my',(e.clientY-r.top)+'px');});
  D.addEventListener('pointerout',function(e){var b=e.target.closest&&e.target.closest('.btn');if(b)b.style.transform='';});}
})();
