(function(){var h=document.getElementById('hdr');if(!h)return;function s(){h.classList.toggle('solid',window.scrollY>30)}s();addEventListener('scroll',s,{passive:true});
var b=document.getElementById('burger'),d=document.getElementById('drawer');if(!b||!d)return;
b.addEventListener('click',function(){var o=d.classList.toggle('open');b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fechar menu':'Abrir menu')});
d.addEventListener('click',function(e){if(e.target.tagName==='A'){d.classList.remove('open');b.setAttribute('aria-expanded','false')}});})();
