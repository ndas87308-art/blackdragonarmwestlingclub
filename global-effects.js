const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root=document.documentElement;
if(!reduce){
  const fx=document.createElement('div'); fx.className='bd-fx'; fx.innerHTML=`<div class="bd-vignette"></div><div class="bd-noise"></div><div class="bd-grid"></div><div class="bd-orb bd-orb-a"></div><div class="bd-orb bd-orb-b"></div><div class="bd-orb bd-orb-c"></div><div class="bd-particles"></div>`; document.body.prepend(fx);
  const field=fx.querySelector('.bd-particles');
  for(let i=0;i<46;i++){const x=document.createElement('i');x.style.setProperty('--x',Math.random()*100+'vw');x.style.setProperty('--y',Math.random()*100+'vh');x.style.setProperty('--d',(4+Math.random()*9)+'s');x.style.setProperty('--delay',(-Math.random()*12)+'s');x.style.setProperty('--size',(1+Math.random()*3)+'px');field.appendChild(x)}
  let raf=0; addEventListener('pointermove',e=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{root.style.setProperty('--mx',(e.clientX/innerWidth-.5).toFixed(3));root.style.setProperty('--my',(e.clientY/innerHeight-.5).toFixed(3))})},{passive:true});
}
// reveal everything deliberately marked, and major sections/cards as they enter view
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('bd-visible');io.unobserve(e.target)}}),{threshold:.08});
document.querySelectorAll('section,.card,.stat,.panel,.feature,.athlete-card,.event-card,.gallery-item,.page-hero').forEach((el,i)=>{if(i<80) {el.classList.add('bd-reveal');io.observe(el)}});
// magnetic-ish buttons without breaking accessibility
if(!reduce) document.querySelectorAll('.btn,.action,.login-btn,.google-admin,.nav-auth').forEach(b=>b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();b.style.setProperty('--tx',((e.clientX-r.left)/r.width-.5)*5+'px');b.style.setProperty('--ty',((e.clientY-r.top)/r.height-.5)*4+'px')},{passive:true}));
