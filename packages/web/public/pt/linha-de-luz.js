// Gráfico «linha de luz» das páginas Homeward e Steward. Contas inventadas, lidas de data-saldos.
(()=>{'use strict';
const $=i=>document.getElementById(i),n0=new Intl.NumberFormat('pt-PT',{maximumFractionDigits:0,useGrouping:'always'}),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'),dc=d=>'dia '+d,dA=dc,hoje=()=>'',D=()=>new Date(),iso=()=>'',mais=()=>'',r2=v=>v,T=[],BL={};
// ---------- linha de luz: o gráfico do saldo como no vídeo da Nexora ----------
const FIO=new Map(),fioV=new Set(),fioQ=matchMedia('(prefers-reduced-motion:reduce)');
document.head.insertAdjacentHTML('beforeend',`<style>
.fio{position:relative;border-radius:20px;overflow:hidden;margin:12px 0 14px;background:radial-gradient(90% 75% at 58% 62%,#0a2026 0,#070d11 55%,#050709 100%);isolation:isolate}
.fio canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fio>svg.g{position:relative;display:block;margin:0;filter:none!important;overflow:hidden}.fio svg text{font-family:Poppins,system-ui,sans-serif;font-weight:300;letter-spacing:.01em}.fio svg text.p{font-size:12px;fill:#a2a4aa;font-weight:400}
.fio .gv line{opacity:.5!important}
.fioC{margin-bottom:14px}.fioC>h3{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.fioC>h3 small{font-weight:400}
.fioT{margin:0;padding:0 18px 20px;position:relative;text-align:center;font:300 clamp(19px,5.2vw,26px)/1.25 Poppins,system-ui,sans-serif;color:#f3f2ee;letter-spacing:-.01em;text-wrap:balance}.fioT em{font:italic 400 1.2em/1 Cormorant,Georgia,serif;white-space:nowrap;font-variant-numeric:lining-nums}
</style>`);
const fioN=v=>(Math.abs(v)<.5?'0':n0.format(v).replace('-','−'))+' €';
const fioDias=(a,b)=>Math.round((D(b)-D(a))/864e5);
// janela até ao fim do mês; na última semana já olha para o mês seguinte
function fioFim(){const d=D(hoje()),f=new Date(d.getFullYear(),d.getMonth()+1,0);return iso(f.getDate()-d.getDate()<7?new Date(d.getFullYear(),d.getMonth()+2,0):f)}
const fioMes=()=>fioDias(hoje(),fioFim());
// dias já passados, para a linha não começar em hoje
function fioPas(c,n){const h=hoje(),v={};let s=c?BL[c]||0:Object.values(BL).reduce((a,x)=>a+x,0);for(const t of T){if(t.d>h)continue;v[t.d]=(v[t.d]||0)+(c?(t.c==c?t.v:0)-(t.p==c?t.v:0):t.p?0:t.v)}const r=[];for(let i=0,d=h;i<=n;i++,d=mais(d,-1)){r.unshift({d,v:r2(s)});s-=v[d]||0}return r}
function fioJunta(c,f,mes){const n=mes?(fioFim().slice(0,7)===hoje().slice(0,7)?+hoje().slice(8)-1:9):Math.max(3,Math.round(f.length/4)),p=fioPas(c,n),k=p.length-1;return{a:Math.abs(f[0].v-p[k].v)<.005?[...p,...f.slice(1)]:[...p,{...f[0],x:', com o que está por pagar ou receber'},...f.slice(1)],hj:k}}
function fio(el,a,o={}){
 const s=$(el),w0=s?.clientWidth;if(!w0||!a.length)return;
 let bx=s.parentNode;if(!bx.classList.contains('fio')){bx=document.createElement('div');bx.className='fio';s.before(bx);bx.append(document.createElement('canvas'),s)}
 bx.querySelector('.fioT')?.remove();if(o.txt)bx.insertAdjacentHTML('beforeend',`<p class="fioT">${o.txt}</p>`);
 const w=s.clientWidth,mini=o.h&&o.h<200,h=o.h||(w>900?380:w>640?350:310),L=mini?16:26,R=mini?16:28,T0=mini?34:62,B=mini?48:88,n=a.length,cv=bx.querySelector('canvas');
 s.style.height=h+'px';s.setAttribute('viewBox',`0 0 ${w} ${h}`);
 const vs=a.map(q=>q.v);let mx=Math.max(...vs),mi=Math.min(...vs);if(mx<0&&-mx<(mx-mi)*.4)mx=0;if(mi>0&&mi<(mx-mi)*.4)mi=0;if(mx-mi<1){mx+=1;mi-=1}
 const x=i=>L+i/Math.max(1,n-1)*(w-L-R),y=v=>T0+(mx-v)/(mx-mi)*(h-T0-B),hj=o.hj??-1;
 const ult=n-1,min=a.reduce((m,q,i)=>i>=Math.max(0,hj)&&q.v<a[m].v?i:m,Math.max(0,hj)),max=a.reduce((m,q,i)=>q.v>a[m].v?i:m,0);
 // etiquetas: cada uma procura o lado onde não tapa a linha nem outra etiqueta
 const P=a.map((q,i)=>[x(i),y(q.v)]),oc=[];const livre=(X,Y,t,fs,pref)=>{const W=t.length*fs*.56+8,H=fs+16,ds=[...(pref==='b'?[[0,1],[-1,1],[1,1],[0,-1],[1,-1],[-1,-1]]:[[0,-1],[1,-1],[-1,-1],[0,1],[1,1],[-1,1]]),[1,0],[-1,0]];let best;for(const[e,[dx,dy]]of ds.entries())for(const g of[16,30,46]){const cx=Math.min(w-W/2-6,Math.max(W/2+6,X+dx*(W/2+(dy?6:g)))),cy=Y+dy*(H/2+g),b=[cx-W/2,cy-H/2,cx+W/2,cy+H/2];let c=e*3+g/6;if(b[1]<4||b[3]>h-(mini?18:30))c+=500;for(let i=0;i<P.length;i++){const p=P[i],q=P[i+1]||p;for(let z=0;z<4;z++){const u=p[0]+(q[0]-p[0])*z/4,v=p[1]+(q[1]-p[1])*z/4;if(u>b[0]&&u<b[2]&&v>b[1]&&v<b[3])c+=9}}for(const k of oc)if(b[0]<k[2]&&b[2]>k[0]&&b[1]<k[3]&&b[3]>k[1])c+=400;if(!best||c<best.c)best={c,cx,cy,b}}oc.push(best.b);return best};
 const G=mini?16:w>640?23:20,et=(i,cor,sub,pref)=>{const t=fioN(a[i].v),q=livre(P[i][0],P[i][1],t,G,pref);return`<text x="${q.cx}" y="${q.cy+G*.2}" text-anchor="middle" font-size="${G}" fill="${cor}">${t}</text><text class="p" x="${q.cx}" y="${q.cy+G*.2+15}" text-anchor="middle">${esc(sub)}</text>`};
 const cm=a[min].v<-.004?'#ff9d6b':'#cdf07e',pt=[];let k='';
 if(hj>=0){k+=et(hj,'#f3f2ee','hoje','a');pt.push([hj,'#ffffff']);if(min!==hj&&min-hj>0){k+=et(min,cm,dc(a[min].d),'b');pt.push([min,cm])}}
 else if(max!==min){const c0=Math.min(...vs)<0?'#ff9d6b':'#cdf07e',mn=vs.indexOf(Math.min(...vs));k+=et(max,'#f3f2ee',o.nd?'':dc(a[max].d),'a')+et(mn,c0,o.nd?'':dc(a[mn].d),'b');pt.push([max,'#ffffff'],[mn,c0])}else{k+=et(ult,'#f3f2ee',dc(a[ult].d),'a');pt.push([ult,'#ffffff'])}
 if(mi<0&&mx>0)k+=`<line x1="${L}" x2="${w-R}" y1="${y(0)}" y2="${y(0)}" stroke="#fff" stroke-dasharray="1 6" opacity=".35"/><text class="p" x="${w-R}" y="${y(0)-5}" text-anchor="end">0</text>`;
 const ei=o.eixo||[[0,dc(a[0].d)],[ult,dc(a[ult].d)]];k+=ei.map(([,t],j)=>`<text class="p" x="${j?w-L+6:L-6}" y="${h-(mini?9:16)}" text-anchor="${j?'end':'start'}">${esc(t)}</text>`).join('');if(hj>0&&!mini&&x(hj)>L+64&&x(hj)<w-R-64)k+=`<text class="p" x="${x(hj)}" y="${h-16}" text-anchor="middle">hoje</text>`;
 s.innerHTML=k;s._q={i:X=>Math.round((X-L)/(w-L-R)*(n-1)),n,A:T0-20,B:h-B+14,at:i=>[x(i),dA(a[i].d)+(a[i].x||''),[[hj>=0&&i>hj?'previsto':'',a[i].v,hj>=0&&i>hj?'#cdf07e':'#fff',P[i][1]]]]};
 try{fioLuz(cv,{w,h,P,hj,pt,mini,cor:o.cor,chave:el+'|'+w+'|'+h+'|'+n+'|'+vs.join()})}catch(e){s.insertAdjacentHTML('afterbegin',`<path d="M${P.map(q=>q.join(' ')).join('L')}" fill="none" stroke="#f4fff9" stroke-width="1.7"/>`);s.style.opacity=1}}
const fioJ=(P,t)=>{const n=P.length;if(n<2)return P[0];const f=t*(n-1),i=Math.min(n-2,Math.floor(f)),u=f-i;return[P[i][0]+(P[i+1][0]-P[i][0])*u,P[i][1]+(P[i+1][1]-P[i][1])*u]};
function fioFil(Q,w,h,F,ds){const M=Q.length,base=Q.reduce((a,q)=>a+q[1],0)/M*.45+h*.335,cx=w*.56,fil=[];
 for(let r=1;r<=F;r++){const t=r/F,sg=.6+t*M*.11,ra=Math.ceil(sg*2.4),e=t*t*(3-2*t);fil.push(Q.map((q,i)=>{let a=0,b=0;for(let j=-ra;j<=ra;j++){const z=Math.exp(-j*j/(2*sg*sg)),k=Math.min(M-1,Math.max(0,i+j));a+=Q[k][1]*z;b+=z}const s=a/b;return[q[0]+(cx-q[0])*t*.27,q[1]*(1-Math.min(1,t*3))+s*Math.min(1,t*3)+(base-s)*e*.66+t*ds]}))}return fil}
// a mesma superfície em SVG, para o ecrã inteiro e para as miniaturas
function fioSvg(P,w,h,id,mi){if(P.length<3||P[P.length-1][0]-P[0][0]<w*.4)return'';const M=Math.min(P.length,140),F=mi?7:16,l=fioFil(Array.from({length:M},(_,i)=>fioJ(P,i/Math.max(1,M-1))),w,h,F,h*.05),p=q=>'M'+q.map(z=>z[0].toFixed(1)+' '+z[1].toFixed(1)).join('L');return`<path d="${p(l[F-2])}" fill="none" stroke="#4fd3cf" stroke-width="${h*(mi?.07:.028)}" opacity=".5" filter="url(#${id}b)"/>`+l.map((q,i)=>`<path d="${p(q)}" fill="none" stroke="#8fe6df" stroke-width="${mi?.6:1.1}" opacity="${(.42*(1-(i+1)/F*.7)).toFixed(2)}"/>`).join('')}
function fioLuz(cv,g){
 const v=FIO.get(cv)||{},novo=v.g?.chave!==g.chave;if(!novo)return;v.g=g;FIO.set(cv,v);
 const dp=Math.min(g.w>640?1.5:2,devicePixelRatio||1),{w,h,P,hj,mini}=g,n=P.length,ctx=cv.getContext('2d');cv.width=w*dp;cv.height=h*dp;cv.style.height=h+'px';
 // superfície: 16 linhas que recuam a partir da linha do saldo e se vão alisando
 const M=Math.min(n,120),F=16,J=t=>fioJ(P,t),Q=Array.from({length:M},(_,i)=>J(M<2?0:i/(M-1))),fil=fioFil(Q,w,h,F,mini?7:15);
 const tr=(c,l)=>{c.beginPath();l.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]))},cor=g.cor||'#4fd3cf';
 // camada fixa: linhas finas e fio branco com brilho
 const fx=document.createElement('canvas');fx.width=cv.width;fx.height=cv.height;const c=fx.getContext('2d');c.scale(dp,dp);c.globalCompositeOperation='lighter';c.lineJoin=c.lineCap='round';
 fil.forEach((l,r)=>{const t=(r+1)/F;c.strokeStyle='#8fe6df';c.globalAlpha=(mini?.2:.3)*(1-t*.72);c.lineWidth=.7;tr(c,l);c.stroke()});
 const fr=c.createLinearGradient(P[0][0],0,P[n-1][0],0),th=hj>=0&&n>1?hj/(n-1):1;fr.addColorStop(0,'#ffffff');fr.addColorStop(Math.min(1,th),'#ffffff');if(th<1){fr.addColorStop(Math.min(1,th+.12),'#f3fbd9');fr.addColorStop(1,'#e2f7a8')}
 const fio1=(k,al,bl,cb)=>{c.globalAlpha=al;c.shadowColor=cb;c.shadowBlur=bl*dp;c.strokeStyle=fr;for(let i=1;i<n;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],d=Math.abs(dy)/(Math.hypot(dx,dy)||1);c.lineWidth=k*(d>.93?.55:1);c.beginPath();c.moveTo(...P[i-1]);c.lineTo(...P[i]);c.stroke()}c.shadowBlur=0};
 fio1(mini?1:1.4,.55,18,'#7fe9e4');fio1(mini?1:1.4,.6,6,'#ffffff');fio1(mini?1.2:1.7,1,0,'#fff');c.globalAlpha=1;
 // neblina: desenhada muito pequena e ampliada, fica desfocada sem filtros
 const nz=document.createElement('canvas'),E=7,nc=nz.getContext('2d');nz.width=Math.ceil(w/E);nz.height=Math.ceil(h/E);const n2=document.createElement('canvas'),nd=n2.getContext('2d');n2.width=nz.width*2;n2.height=nz.height*2;
 const neb=t=>{nc.setTransform(1/E,0,0,1/E,0,0);nc.clearRect(0,0,w,h);nc.globalCompositeOperation='lighter';nc.lineCap=nc.lineJoin='round';nc.strokeStyle=cor;for(const[r,lw,al]of[[8,40,.05],[11,30,.09],[13,20,.15],[15,9,.34]]){nc.globalAlpha=al;nc.lineWidth=lw*(mini?.55:1);const f=t*.5+r*.35;nc.beginPath();fil[r].forEach((q,i)=>{const Y=q[1]+Math.sin(i/M*5.2+f)*(mini?2:6)*(r/F);i?nc.lineTo(q[0],Y):nc.moveTo(q[0],Y)});nc.stroke()}nd.clearRect(0,0,n2.width,n2.height);nd.imageSmoothingQuality='high';nd.drawImage(nz,0,0,n2.width,n2.height)};
 // comprimento do troço previsto, para a centelha que o percorre
 const fut=hj>=0?P.slice(hj):P,cm=[0];for(let i=1;i<fut.length;i++)cm.push(cm[i-1]+Math.hypot(fut[i][0]-fut[i-1][0],fut[i][1]-fut[i-1][1]));const tot=cm[cm.length-1]||1,em=d=>{let i=1;while(i<cm.length-1&&cm[i]<d)i++;const u=(d-cm[i-1])/((cm[i]-cm[i-1])||1);return[fut[i-1][0]+(fut[i][0]-fut[i-1][0])*u,fut[i-1][1]+(fut[i][1]-fut[i-1][1])*u]};
 const po=[],PN=mini?0:Math.min(1100,Math.round(w*2));for(let i=0;i<PN;i++){const l=i%3?fil[Math.floor(Math.random()*F)]:null,q=l?l[Math.floor(Math.random()*M)]:J(Math.random()),a=Math.random()*6.28,d=30+Math.random()*Math.random()*w*.5;po.push([q[0],q[1],q[0]+Math.cos(a)*d,q[1]+Math.sin(a)*d*.7,Math.random()*.35,l?0:1])}
 const luz=(X,Y,r,c0,al)=>{const z=ctx.createRadialGradient(X,Y,0,X,Y,r);z.addColorStop(0,c0);z.addColorStop(1,'#0000');ctx.globalAlpha=al;ctx.fillStyle=z;ctx.beginPath();ctx.arc(X,Y,r,0,7);ctx.fill()};
 const su=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)},svg=cv.parentNode.querySelector('svg.g');
 const pinta=t=>{ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.globalCompositeOperation='lighter';neb(t);const e=su(.55,1.35,t);ctx.imageSmoothingQuality='high';ctx.globalAlpha=su(.1,1.3,t);ctx.drawImage(n2,0,0,cv.width,cv.height);ctx.globalAlpha=e;ctx.drawImage(fx,0,0);ctx.setTransform(dp,0,0,dp,0,0);
  if(t<1.7){const f=1-su(1.05,1.7,t);for(const q of po){const u=su(q[4],1.05+q[4]*.4,t);ctx.globalAlpha=f*(q[5]?.85:.4)*su(0,.35,t);ctx.fillStyle=q[5]?'#ffffff':'#7fe0da';ctx.fillRect(q[2]+(q[0]-q[2])*u,q[3]+(q[1]-q[3])*u,q[5]?1.1:.9,q[5]?1.1:.9)}}
  for(const[i,c0]of g.pt){const pu=1+.12*Math.sin(t*2+i);luz(P[i][0],P[i][1],(mini?9:17)*pu,c0,.55*e);ctx.globalAlpha=e;ctx.fillStyle=c0;ctx.beginPath();ctx.arc(P[i][0],P[i][1],mini?2.6:3.6,0,7);ctx.fill()}
  if(hj>=0&&t>1.8&&fut.length>2){const ci=5.5,u=((t-1.8)%ci)/3.4;if(u<1.15)for(let j=0;j<16;j++){const d=(u-j*.007)*tot;if(d<0||d>tot)continue;const q=em(d);luz(q[0],q[1],j?4:9,'#eaffb4',(j?.3*(1-j/16):.9)*Math.min(1,(1.05-u)*6>0?(1.05-u)*6:0))}}
  svg.style.opacity=su(.95,1.6,t)};
 v.pinta=pinta;v.t0=null;if(!v.ob){v.ob=new IntersectionObserver(z=>{v.vis=z[z.length-1].isIntersecting;if(v.vis){v.ini=performance.now();v.anda?.()}});v.ob.observe(cv)}
 const anda=()=>{if(v.ra)return;const f=ag=>{v.ra=0;if(!cv.isConnected){v.ob.disconnect();FIO.delete(cv);return}if(!v.vis||document.hidden){v.pa=ag;return}if(v.t0==null){v.t0=ag-(fioV.has(g.chave)?1800:0);fioV.add(g.chave)}if(v.pa){v.t0+=ag-v.pa;v.pa=0}const t=(ag-v.t0)/1e3;if(fioQ.matches){v.pinta(1.75);svg.style.opacity=1;return}if(v.an&&t<1.8){v.so=(v.so||0)+Math.min(400,ag-v.an);v.nn=(v.nn||0)+1}v.an=ag;const len=v.nn>5&&v.so/v.nn>45;if(t<1.8||ag-(v.ul||0)>48){v.ul=ag;if(t>1.8&&(len||ag-v.ini>25e3)){v.pinta(1.79);v.an=0;return}v.pinta(t)}v.ra=requestAnimationFrame(f)};v.ra=requestAnimationFrame(f)};
 v.anda=anda;v.ini=performance.now();if(fioQ.matches||v.vis){v.vis=v.vis??true;anda()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)for(const v of FIO.values())if(v.vis)v.anda?.()});

const el=$('luz');if(!el)return;const a=[];let v=0;const S=JSON.parse(el.dataset.saldos);for(let d=1;d<=31;d++){if(d in S)v=S[d];a.push({d,v})}
const faz=()=>fio('luz',a,{hj:+el.dataset.hoje-1,txt:'O mês acaba com <em>'+fioN(v)+'</em>'});
let lw=0;new ResizeObserver(()=>{const w=el.clientWidth;if(w&&w!==lw){lw=w;faz()}}).observe(el);
})();
