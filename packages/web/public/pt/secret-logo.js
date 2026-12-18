// Entrada discreta: 5 toques rápidos no logótipo abrem o backoffice.
(function(){var l=document.querySelector('a[aria-label^="Nexora"]');if(!l)return;var n=0,t;
l.addEventListener('click',function(e){e.preventDefault();n++;clearTimeout(t);var href=l.getAttribute('href');
if(n>=5){n=0;location.href='/backoffice';return}
t=setTimeout(function(){var c=n;n=0;if(c<5){if(href&&href.charAt(0)=='#'){var el=document.querySelector(href);el?el.scrollIntoView({behavior:'smooth'}):scrollTo({top:0,behavior:'smooth'})}else if(href)location.href=href}},450)});})();
