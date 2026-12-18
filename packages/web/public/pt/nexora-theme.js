(function(){var h=document.getElementById('hdr');if(!h)return;function s(){h.classList.toggle('solid',window.scrollY>30)}s();addEventListener('scroll',s,{passive:true});
var b=document.getElementById('burger'),d=document.getElementById('drawer');if(!b||!d)return;
b.addEventListener('click',function(){var o=d.classList.toggle('open');b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fechar menu':'Abrir menu')});
d.addEventListener('click',function(e){if(e.target.tagName==='A'){d.classList.remove('open');b.setAttribute('aria-expanded','false')}});})();
(function(){var els=document.querySelectorAll('.rv');if(!els.length)return;var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!reduce&&'IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{threshold:.12});els.forEach(function(e){if(!e.classList.contains('on'))io.observe(e)})}else{els.forEach(function(e){e.classList.add('on')})}})();
