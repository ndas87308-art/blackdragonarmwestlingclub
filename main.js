const menu=document.querySelector('.menu');
const mobilePanel=document.querySelector('.mobile-panel');
if(menu&&mobilePanel){menu.addEventListener('click',()=>mobilePanel.classList.toggle('open'));mobilePanel.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>mobilePanel.classList.remove('open')))}
function observeReveals(){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('show');observer.unobserve(e.target)}}),{threshold:.12});
 document.querySelectorAll('.reveal:not(.show)').forEach(el=>observer.observe(el));
}
const current=(location.pathname.split('/').pop()||'index.html').toLowerCase();
document.querySelectorAll('.navlinks a,.mobile-panel a').forEach(a=>{if((a.getAttribute('href')||'').toLowerCase()===current)a.classList.add('active')});
observeReveals();
document.addEventListener('content:ready',observeReveals);
document.querySelectorAll('[data-count]').forEach(el=>{const target=Number(el.dataset.count),duration=1100,start=performance.now();const tick=now=>{const p=Math.min((now-start)/duration,1);el.textContent=Math.floor((1-Math.pow(1-p,3))*target)+(p===1?'+':'');if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)});
document.querySelectorAll('.gallery-item img').forEach(img=>{img.addEventListener('click',()=>{const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9999;display:grid;place-items:center;padding:20px;cursor:zoom-out';overlay.innerHTML=`<img src="${img.src}" alt="${img.alt}" style="max-width:min(100%,1100px);max-height:90vh;object-fit:contain;border:1px solid #333;box-shadow:0 30px 90px #000">`;overlay.onclick=()=>overlay.remove();document.body.appendChild(overlay)})});
