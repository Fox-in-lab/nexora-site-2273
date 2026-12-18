/* Motor da visita virtual. VT() é autónomo: vai tal e qual para o ficheiro exportado. */
function VT(){
const G={};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],hyp=Math.hypot,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
G.area=p=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
G.orient=p=>G.area(p)<0?p.slice().reverse():p;
G.inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
G.center=p=>{let a=0,x=0,y=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],k=u[0]*v[1]-v[0]*u[1];a+=k;x+=(u[0]+v[0])*k;y+=(u[1]+v[1])*k}
 let c=Math.abs(a)<1e-6?p[0]:[x/(3*a),y/(3*a)];if(G.inside(p,c[0],c[1]))return c;
 let best=c,bd=-1,b=G.bbox(p);for(let i=1;i<12;i++)for(let j=1;j<12;j++){const q=[b[0]+(b[2]-b[0])*i/12,b[1]+(b[3]-b[1])*j/12];if(!G.inside(p,q[0],q[1]))continue;let d=1e9;for(let k=0;k<p.length;k++)d=Math.min(d,G.seg(q,p[k],p[(k+1)%p.length]).d);if(d>bd){bd=d;best=q}}return best};
G.bbox=p=>[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
G.seg=(q,a,b)=>{const u=sub(b,a),L=hyp(u[0],u[1])||1e-9,t=((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1])/L,c=clamp(t,0,L);return{t,L,u:[u[0]/L,u[1]/L],d:hyp(q[0]-a[0]-u[0]/L*c,q[1]-a[1]-u[1]/L*c)}};
G.convex=p=>{for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<-1e-3)return false}return true};
G.blocked=(pts,a,b)=>{for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length],r=sub(b,a),s=sub(q,p),k=r[0]*s[1]-r[1]*s[0];if(Math.abs(k)<1e-9)continue;const w=sub(p,a),t=(w[0]*s[1]-w[1]*s[0])/k,u=(w[0]*r[1]-w[1]*r[0])/k;if(t>.002&&t<.985&&u>=0&&u<=1)return true}return false};
/* vãos: a que paredes pertence cada um */
G.link=(rooms,ops)=>ops.map(o=>{if(o.type==='stairs')return{o,sides:[]};let all=[];
 for(const r of rooms){if((r.level||0)!==(o.level||0))continue;let b=null;for(let i=0;i<r.pts.length;i++){const s=G.seg([o.x,o.y],r.pts[i],r.pts[(i+1)%r.pts.length]);if(s.d<.45&&s.t>.1&&s.t<s.L-.1&&(!b||s.d<b.d))b={r,i,...s}}if(b)all.push(b)}
 all.sort((a,b)=>a.d-b.d);const s0=all[0];if(!s0)return{o,sides:[]};
 const s1=all.find(s=>s!==s0&&Math.abs(s.u[0]*s0.u[1]-s.u[1]*s0.u[0])<.25&&s.u[0]*s0.u[0]+s.u[1]*s0.u[1]<0);return{o,sides:s1?[s0,s1]:[s0],u:s0.u}});
/* câmara: pose {x,y,h,yaw,pitch (graus),f (focal/largura),asp (l/a),pano} */
G.basis=c=>{const a=c.yaw*Math.PI/180,p=(c.pitch||0)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p);return{F:[ca*cp,sp,sa*cp],R:[-sa,0,ca],U:[-ca*sp,cp,-sa*sp]}};
G.project=(c,X,Y,Z,B)=>{B=B||G.basis(c);const d=[X-c.x,Y-c.h,Z-c.y],dot=v=>d[0]*v[0]+d[1]*v[1]+d[2]*v[2];
 if(c.pano){const a=c.yaw*Math.PI/180,f=d[0]*Math.cos(a)+d[2]*Math.sin(a),r=-d[0]*Math.sin(a)+d[2]*Math.cos(a),L=hyp(d[0],d[1],d[2])||1e-6;return{u:.5+Math.atan2(r,f)/6.283185,v:.5-Math.asin(clamp(d[1]/L,-1,1))/Math.PI,z:1}}
 const z=dot(B.F);return{u:.5+c.f*dot(B.R)/z,v:.5-c.f*c.asp*dot(B.U)/z,z}};
G.cam=p=>({x:p.x,y:p.y,h:p.h,yaw:p.yaw,pitch:p.pitch,f:p.f,asp:p.w/p.h_px,pano:p.mode==='360'});
/* abaixo do primeiro valor avisa que a zona é recriada; só deixa de avisar acima do segundo */
G.REC=[.38,.5];
G.isSpot=p=>p.mode!=='detail'&&p.room&&p.x!=null;

const CSS=`.vt{--k:#060709;--c:#f3f2ee;--m:#b5b9bd;--l:#34383c;--g:#0b0d10e0;--cy:#53dce9;--li:#bdf069;position:relative;overflow:hidden;width:100%;height:100%;background:#0b0d10;color:var(--c);touch-action:none;user-select:none;-webkit-user-select:none;font:400 15px/1.35 Poppins,system-ui,sans-serif}
.vt canvas{display:block;width:100%;height:100%;cursor:grab;outline-offset:-3px}.vt canvas:active{cursor:grabbing}
.vt button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}
.vt button:focus-visible,.vt a:focus-visible,.vt canvas:focus-visible{outline:2px solid var(--cy);outline-offset:2px}
.vt-l{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.vt-l>*{position:absolute;left:0;top:0;pointer-events:auto;will-change:transform}
.vt .vt-door{background:var(--g);border:1px solid #f3f2ee59;border-radius:99px;padding:9px 17px;font-weight:500;white-space:nowrap}.vt .vt-door:hover{border-color:var(--cy);color:var(--cy)}
.vt .vt-door::after{content:"";position:absolute;left:50%;top:100%;width:1px;height:18px;background:var(--c);margin-left:-.5px}
.vt .vt-spot{width:46px;height:46px;display:grid;place-items:center}.vt .vt-spot i{width:34px;height:20px;border-radius:50%;border:2px solid var(--c);background:#53dce940;box-shadow:0 0 0 1px #0607097a,0 1px 8px #0008}
.vt .vt-spot:hover i{background:var(--li)}.vt .vt-room{background:var(--g);border:1px solid #f3f2ee59;border-radius:99px;padding:7px 14px;font-weight:500;white-space:nowrap}.vt .vt-room:hover{border-color:var(--li);color:var(--li)}
.vt-top{position:absolute;left:14px;top:14px;right:14px;display:flex;justify-content:space-between;gap:10px;align-items:flex-start;pointer-events:none}
.vt-top>*{pointer-events:auto}.vt-name{background:var(--g);border:1px solid var(--l);border-radius:14px;padding:11px 17px 12px;max-width:60%}.vt-name b{display:block;font-weight:400;font-size:14px;color:var(--m)}.vt-name span{display:block;font:italic 500 27px/1 "Cormorant Garamond",Georgia,serif;margin-top:3px}.vt-name.h span{font:400 15px/1.35 Poppins,system-ui,sans-serif}
.vt-btns{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.vt .vt-btns>*{background:var(--g);border:1px solid var(--l);border-radius:99px;min-height:44px;padding:0 18px;font-weight:500;font-size:14px;display:inline-flex;align-items:center;text-decoration:none;color:var(--c)}.vt .vt-btns>:hover{border-color:var(--c)}
.vt .vt-btns>[aria-pressed=true]{background:var(--cy);border-color:var(--cy);color:var(--k)}.vt .vt-btns>a{background:var(--li);border-color:var(--li);color:var(--k)}
.vt-bot{position:absolute;left:14px;right:14px;bottom:14px;display:flex;justify-content:space-between;align-items:flex-end;gap:12px;pointer-events:none}
.vt-strip{display:flex;gap:6px;overflow-x:auto;pointer-events:auto;min-width:0;padding:3px;touch-action:pan-x}.vt .vt-strip button{flex:none;width:92px;height:62px;border-radius:10px;overflow:hidden;border:2px solid #f3f2ee80;background:#0b0d10 center/cover}
.vt .vt-strip button[aria-current=true]{border-color:var(--li)}
.vt-map{pointer-events:auto;margin-left:auto;flex:none;width:clamp(120px,19vw,210px);background:var(--g);border:1px solid var(--l);border-radius:14px;padding:10px}.vt-map svg{display:block;width:100%;max-height:190px}
.vt-map polygon{fill:#16191d;stroke:var(--c);cursor:pointer}.vt-map polygon:hover{fill:#24454a}.vt-map polygon.on{fill:var(--li)}
.vt-map .lv{display:flex;gap:4px;margin-bottom:8px}.vt .vt-map .lv button{flex:1;border-radius:99px;border:1px solid var(--l);min-height:34px;font-size:13px;font-weight:500}.vt .vt-map .lv button[aria-pressed=true]{background:var(--cy);border-color:var(--cy);color:var(--k)}
.vt .vt-by{display:block;padding:11px 0 2px}.vt .vt-by svg{height:11px;margin:0 auto}.vt-by:hover{opacity:.75}
.vt-wait{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;text-align:center;background:var(--k);gap:26px;color:var(--m)}.vt-wait>i{display:block;width:220px;height:2px;background:#25272a;overflow:hidden}.vt-wait>i b{display:block;height:100%;width:0;background:var(--cy)}
.vt-logo{display:block;fill:none;stroke:#f3f2ee;stroke-width:8;stroke-linejoin:round;overflow:visible}.vt-logo .a{stroke:#bdf069;stroke-linecap:round;stroke-width:10}.vt-logo .b{stroke:#53dce9;stroke-linecap:round;stroke-width:10}
.vt-wait .vt-logo{width:min(300px,62vw)}.vt-wait .vt-logo path{stroke-dasharray:1;animation:vtd 1.3s ease both}@keyframes vtd{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.vt-end{position:absolute;inset:0;z-index:3;background:#060709b8;display:grid;place-content:center;justify-items:center;gap:26px;padding:24px;text-align:center}.vt-end p{margin:0;font:italic 500 clamp(38px,7vw,64px)/1.05 "Cormorant Garamond",Georgia,serif}.vt-end>div{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}.vt .vt-end button,.vt .vt-end a{display:inline-flex;align-items:center;gap:10px;min-height:50px;padding:0 24px;border-radius:99px;border:1px solid #f3f2ee80;background:#060709;color:var(--c);font-weight:500;text-decoration:none}.vt .vt-end .rp{background:var(--cy);border-color:var(--cy);color:var(--k)}.vt .vt-end a{background:var(--li);border-color:var(--li);color:var(--k)}.vt.ended .vt-top,.vt.ended .vt-bot,.vt.ended .vt-l{visibility:hidden}
.vt-box{position:absolute;inset:0;background:#060709f2;display:grid;place-items:center;padding:20px}.vt-box img{max-width:100%;max-height:calc(100% - 10px);object-fit:contain;min-height:0}.vt .vt-box button{position:absolute;right:14px;top:14px;background:var(--g);border:1px solid var(--c);border-radius:99px;min-height:44px;padding:0 20px;font-weight:500}
.vt-left{max-width:60%;display:grid;justify-items:start;gap:8px}.vt-left .vt-name{max-width:100%}
.vt .vt-rec{background:var(--g);border:1px solid var(--cy);border-radius:99px;min-height:40px;padding:0 16px 0 13px;font-size:14px;font-weight:500;display:inline-flex;align-items:center;gap:9px;text-align:left}.vt .vt-rec::before{content:"";flex:none;width:15px;height:15px;border-radius:4px;background:repeating-linear-gradient(135deg,var(--cy) 0 2.5px,#0b0d10 2.5px 5px)}.vt .vt-rec[aria-pressed=true]{background:var(--cy);color:var(--k)}
.vt-recp{margin:0;max-width:34ch;background:var(--g);border:1px solid var(--l);border-radius:14px;padding:11px 15px;font-size:14px;line-height:1.45}
.vt-help{box-sizing:border-box;position:absolute;left:50%;bottom:100px;transform:translateX(-50%);z-index:2;display:flex;align-items:stretch;gap:24px;background:#0b0d10f2;border:1px solid var(--l);border-radius:18px;padding:16px 18px 16px 24px;max-width:calc(100% - 28px)}.vt-help>div{display:grid;justify-items:center;align-content:space-between;gap:10px;text-align:center;font-size:14px;line-height:1.35;width:132px}.vt-help svg{color:var(--cy)}.vt .vt-help>button{align-self:center;flex:none;background:var(--cy);color:var(--k);font-weight:500;border-radius:99px;min-height:44px;padding:0 20px}
.vt-help .ks{display:flex;gap:4px;min-height:32px;align-items:center}.vt-help kbd{display:grid;place-items:center;width:28px;height:28px;border:1px solid #f3f2ee80;border-radius:7px;font:500 14px/1 Poppins,system-ui,sans-serif}.vt-help kbd.on{background:var(--li);border-color:var(--li);color:var(--k)}
.vt-tip{position:absolute;left:50%;bottom:100px;transform:translateX(-50%);margin:0;background:var(--g);border:1px solid var(--l);border-radius:99px;padding:10px 20px;white-space:nowrap;pointer-events:none;font-size:14px}
.vt.ended .vt-tip,.vt.ended .vt-help{display:none}
.vt [hidden]{display:none!important}
@media(prefers-reduced-motion:reduce){.vt-wait .vt-logo path{animation:none}}
@media(max-width:1560px){.vt-help.all{flex-direction:column;align-items:stretch;gap:14px;padding:22px;bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100% - 28px))}.vt-help.all>div{width:auto;grid-template-columns:124px 1fr;align-items:center;justify-items:start;text-align:left;gap:16px}.vt-help.all>div>:first-child{justify-self:center}}
@media(max-width:1080px){.vt-help{flex-direction:column;align-items:stretch;gap:12px;padding:18px;bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(370px,calc(100% - 28px))}.vt-help>div{width:auto;display:grid;grid-template-columns:124px 1fr;align-items:center;justify-items:start;text-align:left;gap:14px}.vt-help>div>:first-child{justify-self:center}.vt .vt-help>button{margin-top:4px}}
@media(pointer:coarse){.vt-help>div,.vt-help.all>div{grid-template-columns:40px 1fr}}
@media(max-width:620px){.vt-top{flex-direction:column;align-items:stretch;gap:8px}.vt-btns{order:-1;flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px}.vt-btns::-webkit-scrollbar{display:none}.vt .vt-btns>*{flex:none;min-height:40px}.vt-left{max-width:100%;flex:none}.vt-recp{position:absolute;left:0;right:0;top:100%;margin-top:8px;max-width:none}.vt .vt-rec{font-size:13px;white-space:nowrap}.vt .vt-btns>.q{width:44px;padding:0;justify-content:center;font-size:0}.vt .vt-btns>.q::after{content:"?";font-size:17px}.vt-tip{bottom:auto;top:34%}.vt-name{padding:9px 13px}.vt-name b{font-size:13px}.vt-name span{font-size:23px}.vt-name.h span{font-size:13px}.vt .vt-btns>*{padding:0 14px;font-size:13px}.vt .vt-strip button{width:74px;height:52px}}`;
G.logo='<svg class="vt-logo" viewBox="0 0 640 96" role="img" aria-label="Nexora">'+[['M8 82V10L72 82V10'],['M114 10H175M114 46H175M114 82H175'],['M226 12L296 80','a'],['M296 12L226 80','b'],['M352 10H389Q407 10 407 28V64Q407 82 389 82H352Q334 82 334 64V28Q334 10 352 10Z'],['M452 82V10H488Q516 10 516 28Q516 46 488 46H452M485 46L516 82'],['M590 12L628 82H552Z']].map(([d,c])=>`<path pathLength="1" d="${d}"${c?` class="${c}"`:''}/>`).join('')+'</svg>';

const VS=`attribute vec2 st;attribute vec2 lo;attribute float kd;varying vec3 vP;varying vec3 vN;varying vec2 vS;varying vec2 vL;varying float vK;
void main(){vP=position;vN=normal;vS=st;vL=lo;vK=kd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FS=n=>`precision highp float;varying vec3 vP;varying vec3 vN;varying vec2 vS;varying vec2 vL;varying float vK;
uniform vec2 uD;uniform vec3 uC;uniform sampler2D uB;uniform float uHas;uniform float uPat;uniform float uSky;uniform float uDoll;uniform sampler2D uT;uniform float uDet;uniform sampler2D uAt;uniform float uNt;uniform vec4 uHole;uniform float uCov;uniform float uMat;
struct Q{vec3 p;vec3 R;vec3 U;vec3 F;vec2 f;vec2 o;float s;float k;};
uniform Q a0;uniform Q a1;uniform sampler2D t0;uniform sampler2D t1;
${n?`uniform Q q[${n}];`+Array.from({length:n},(_,i)=>`uniform sampler2D s${i};`).join(''):''}
vec3 pj(Q c,vec3 d){if(c.s>.5){vec2 h=normalize(c.F.xz);float r=-d.x*h.y+d.z*h.x,f=dot(d.xz,h);return vec3(.5+atan(r,f)/6.283185,.5+asin(clamp(d.y/length(d),-1.,1.))/3.141593,1.);}
 float z=dot(d,c.F);return vec3(.5+c.f.x*dot(d,c.R)/z,.5+c.f.y*dot(d,c.U)/z,z);}
float ed(Q c,vec3 u,float w){if(c.s>.5)return 1.;if(u.z<.02)return 0.;vec2 m=min(u.xy,1.-u.xy);return smoothstep(0.,w,m.x)*smoothstep(0.,w,m.y);}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.03+17.1;a*=.5;}return v;}
/* materiais recriados (versão 2.0) */
vec3 wood(vec3 p,vec3 c){float g=fbm(vec2(p.x*.7,(p.z+p.y)*7.));float r=fract((p.z*2.3+p.y*1.7)*3.1+g*2.6);float ring=smoothstep(.0,.18,r)*smoothstep(1.,.55,r);float pore=vn(vec2(p.x*90.,(p.z+p.y)*9.));return c*(.78+.26*ring)*(.9+.12*g)*(.96+.06*pore);}
/* textura sem repetição visível: cada vértice da grelha desloca a amostra ao acaso e mistura-se com os vizinhos */
vec3 st4(vec2 u){vec2 i=floor(u),f=fract(u);f=f*f*(3.-2.*f);vec2 j=vec2(1.,0.);
 vec3 a=texture2D(uT,u+vec2(hs(i),hs(i+7.3))*5.).rgb,b=texture2D(uT,u+vec2(hs(i+j),hs(i+j+7.3))*5.).rgb,c=texture2D(uT,u+vec2(hs(i+j.yx),hs(i+j.yx+7.3))*5.).rgb,d=texture2D(uT,u+vec2(hs(i+1.),hs(i+8.3))*5.).rgb;
 float wa=(1.-f.x)*(1.-f.y),wb=f.x*(1.-f.y),wc=(1.-f.x)*f.y,wd=f.x*f.y;vec3 m=a*wa+b*wb+c*wc+d*wd;return .5+(m-.5)/sqrt(wa*wa+wb*wb+wc*wc+wd*wd);}
vec3 metal(vec3 p,vec3 c){float br=vn(vec2((p.x+p.z)*140.,p.y*4.));return c*(.82+.1*br+.08*fbm(p.xz*3.+p.y));}
/* o ponto está à vista desta câmara, ou tem um móvel ou uma parede à frente? */
float vis(Q c,vec3 d,vec3 u){if(c.s>.5||uNt<.5)return 1.;float l=length(d),s=0.;vec2 t=clamp(u.xy,.002,.998);for(int i=0;i<4;i++){vec2 j=vec2(float(i==1||i==3)-.5,float(i>1)-.5)/2048.*1.4;vec4 z=texture2D(uAt,(c.o+t)/uNt+j);s+=step(l,(z.r+z.g/255.)*25.*1.012+.045);}return s*.25;}
vec3 sky(float t){return mix(mix(vec3(.60,.70,.60),vec3(.80,.87,.90),smoothstep(.28,.44,t)),vec3(.62,.79,.95),smoothstep(.45,1.,t));}
void main(){vec3 N=normalize(vN),c;float cv=0.;if(vP.x>uHole.x&&vP.x<uHole.z&&vP.z>uHole.y&&vP.z<uHole.w)discard;
 if(uSky>.5){c=sky(.5+.9*normalize(vP-cameraPosition).y);}
 else{vec3 b=uC;
  if(uPat>.5&&uPat<1.5){vec2 g=vec2(vS.x/1.5,vS.y/.15);float r=floor(g.y);g.x+=hs(vec2(r,3.))*3.;vec2 w=fract(g);b*=.86+.24*hs(vec2(floor(g.x),r));b*=1.-.32*step(w.y,.02)-.25*step(w.x,.003);b*=.985+.03*sin(vS.y*90.+3.*sin(vS.x*4.+r*7.));}
  else if(uPat>1.5&&uPat<2.5){vec2 g=vS/.45;vec2 w=fract(g);b*=.95+.08*hs(floor(g));b*=1.-.22*max(step(w.x,.014),step(w.y,.014));}
  else if(uPat>2.5){vec2 g=vS/.7;float r=floor(g.y);g.x+=r*.37;vec2 w=fract(g);b*=.8+.3*hs(floor(g));b*=1.-.3*max(step(w.x,.02),step(w.y,.02));}
  float bump=0.;vec2 nq=uMat>.5?vec2(vP.x+vP.y*.7,vP.z-vP.y*.4):vS;
  if(uHas>.5)b=texture2D(uB,vS/uD).rgb;
  if(uDet>0.){vec2 tu=vS/uDet;vec3 t0=st4(tu);b*=mix(vec3(1.),clamp(t0*2.,0.,2.),.8);float l0=dot(t0,vec3(.333)),lx=dot(st4(tu+vec2(.008,0.)),vec3(.333)),ly=dot(st4(tu+vec2(0.,.008)),vec3(.333));bump=clamp((l0-lx+l0-ly)*1.1,-.14,.14);}
  float mn=fbm(nq*2.7)*.6+fbm(nq*13.)*.4;b*=.93+.14*mn;
  vec2 e2=min(vS,uD-vS);if(uMat<.5)b*=1.-.2*exp(-e2.x/.32)-.24*exp(-e2.y/.28);
  if(abs(N.y)<.5)b*=.95+.05*abs(N.x);
  if(uMat>.5&&uMat<1.5)b=wood(vP,uC);else if(uMat>1.5&&uMat<2.5)b=metal(vP,uC);
  if(vK>.5&&vK<1.5){b=sky(vL.y*.75+.12);vec2 m=abs(vL-.5);if(m.x<.012||max(m.x,m.y)>.475)b=vec3(.93,.92,.89);}
  else if(vK>1.5&&vK<2.5)b=wood(vP,vec3(.50,.35,.23));
  else if(vK>2.5){b=wood(vP,vec3(.47,.32,.2));vec2 m=abs(vL-.5);float f=max(abs(m.x-.36),0.);if(m.x<.37&&m.y<.43&&(m.x>.35||m.y>.42))b*=.72;if(abs(vL.x-.9)<.02&&abs(vL.y-.48)<.012)b=vec3(.8);}
  {vec3 V=normalize(cameraPosition-vP),Ld=normalize(vec3(.42,.85,.31));float dif=max(dot(N,Ld),0.);float lit=.92+.06*N.y+.22*(dif-.3)+bump;
   float mt=step(1.5,uMat)*step(uMat,2.5),sp=pow(max(dot(reflect(-Ld,N),V),0.),mix(14.,34.,mt))*mix(N.y>.5?.07:.025,.4,mt);
   b=b*lit*vec3(1.03,1.,.95)+sp*vec3(1.,.96,.88);}
  c=b;
  ${n?`vec3 S=vec3(0.);float W=0.,A=0.;vec3 d,u;float g,w,f,l;vec4 x;`+Array.from({length:n},(_,i)=>`
  d=vP-q[${i}].p;l=length(d);u=pj(q[${i}],d);g=ed(q[${i}],u,.07);if(g>0.){f=max(dot(-N,d)/l,0.);x=texture2D(s${i},u.xy);g*=smoothstep(.03,.16,f)*vis(q[${i}],d,u)*x.a;vec3 k=cameraPosition-q[${i}].p;w=g*(.25+f)/(.3+dot(k,k)*(1.-uDoll)+uDoll*l*.4);w=w*w*w+1e-7*g;S+=w*x.rgb;W+=w;A=max(A,g);}`).join('')+`if(W>0.)c=mix(c,S/W,A);cv=A;`:''}
 }
 vec3 D,v;float m;
 if(a0.k>0.){D=vP-a0.p;v=pj(a0,D);m=a0.k*ed(a0,v,.035);if(m>0.){m*=max(vis(a0,D,v),smoothstep(.9,1.,a0.k));cv=max(cv,m);c=mix(c,texture2D(t0,v.xy).rgb,m);}}
 if(a1.k>0.){D=vP-a1.p;v=pj(a1,D);m=a1.k*ed(a1,v,.035);if(m>0.){m*=max(vis(a1,D,v),smoothstep(.9,1.,a1.k));cv=max(cv,m);c=mix(c,texture2D(t1,v.xy).rgb,m);}}
 if(uSky>.5)cv=1.;
 if(uCov>1.5)c=mix(c,mix(vec3(.03,.06,.07),vec3(.33,.86,.91),step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/18.))),.42*(1.-smoothstep(.3,.7,cv)));
 else if(uCov>.5)c=vec3(cv,uSky>.5?0.:1.,0.);
 gl_FragColor=vec4(c,1.);}`;
/* placas holográficas à entrada das divisões: abrem-se ao meio quando alguém as atravessa */
const HV=`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const HF=`precision highp float;varying vec2 vU;uniform sampler2D uTx;uniform vec2 uS;uniform vec2 uC;uniform float uP;uniform float uA;uniform float uO;uniform float uT;
float hh(float n){return fract(sin(n*91.7)*43758.5);}
float bx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){vec2 p=vec2((vU.x-.5)*uS.x,vU.y*uS.y);float k=uO*uO,e=smoothstep(0.,1.,uA),g=1.-smoothstep(.82,1.,uO);
 vec3 CY=vec3(.33,.86,.91),LI=vec3(.74,.94,.41),L=vec3(0.);float a=0.;
 float X=p.x-uC.x,sg=X<0.?-1.:1.,x=X-sg*k*uP*.62-(hh(floor(p.y/.022))-.5)*k*uP*.5;float ok=step(0.,x*sg);vec2 q=vec2(x,p.y-uC.y),b=vec2(uP*.5,uP*.215*e+.002);
 float d=bx(q,b,.035),in_=(1.-smoothstep(-.004,.004,d))*ok;
 a=in_*.62*e;L+=vec3(.012,.05,.062)*in_*e;L+=CY*in_*e*(.05+.05*smoothstep(.2,-.2,q.y/uP));
 vec2 c=abs(q)-b;float edge=1.-smoothstep(.002,.007,abs(d)),cor=step(-.13*uP,c.x)*step(-.09*uP,c.y);L+=CY*ok*e*(edge*.4+(1.-smoothstep(.004,.011,abs(d)))*cor*.95);L+=CY*ok*e*exp(-max(d,0.)/.05)*(1.-in_)*.16;
 if(in_>0.&&abs(q.x)<b.x&&abs(q.y)<uP*.25){vec4 t=texture2D(uTx,vec2(q.x/uP+.5,q.y/(uP*.5)+.5));float f=.93+.07*sin(uT*7.+p.y*30.);float m=in_*smoothstep(.45,1.,uA);L+=(vec3(.95,1.,1.)*t.r+CY*t.g*.75+LI*t.b)*m*f;a=max(a,max(t.r,t.b)*m*.95);}
 L+=CY*in_*e*.05*step(.5,fract(p.y/.016-uT*.5));
 float y0=mod(uT*.6,uS.y+1.2)-.4;L+=CY*exp(-abs(p.y-y0)/.035)*(.10+.30*in_)*e;
 float s=min(p.x+uS.x*.5,uS.x*.5-p.x);L+=CY*e*(exp(-s/.012)*.75+exp(-s/.09)*.2);L+=CY*e*exp(-p.y/.02)*.6;
 float r=length(p-uC),w=uO*(1.-uO)*4.;L+=CY*w*exp(-abs(r-uO*1.15)/.03)*.8+LI*w*exp(-abs(r-uO*.8)/.012)*.35;
 gl_FragColor=vec4(L,a)*g*min(1.,uA*2.5);}`;
const hex=h=>{const n=parseInt((h||'#e9e4da').slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const PAT={madeira:[1,'#9a6a43'],mosaico:[2,'#cfcac0'],pedra:[3,'#a9a498'],liso:[0,'#b9b2a6']};

G.engine=function(THREE,root,house,opt){
 opt=opt||{};const V3=THREE.Vector3,E=t=>document.createElement(t),T=(t,c,x)=>{const e=E(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 if(!document.getElementById('vt-css')){const s=E('style');s.id='vt-css';s.textContent=CSS;document.head.append(s)}
 const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 root.replaceChildren();const el=T('div','vt');root.append(el);
 const rooms=house.rooms.map(r=>({...r,level:r.level||0,pts:G.orient(r.pts)})).filter(r=>r.pts.length>2&&Math.abs(G.area(r.pts))>.3);
 const R=id=>rooms.find(r=>r.id===id),LH=house.levels.map(l=>l.h||2.6),LY=[];let acc=0;LH.forEach((h,i)=>{LY[i]=acc;acc+=h+.35});
 const photos=house.photos.filter(p=>R(p.room)),spots=photos.filter(G.isSpot);
 const links=G.link(rooms,house.openings);
 let gl;try{gl=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:!!opt.keep})}catch(e){el.append(T('div','vt-wait','Este navegador não consegue mostrar 3D. Experimente no Chrome ou no Safari atualizados.'));return{destroy(){}}}
 gl.setPixelRatio(Math.min(devicePixelRatio||1,opt.dpr||1.75));const cv=gl.domElement;cv.tabIndex=0;cv.setAttribute('aria-label','Visita virtual: arraste para olhar em volta, toque no chão para andar, use as setas do teclado');el.append(cv);
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(65,1,.04,400);sc.background=new THREE.Color('#0b0d10');
 const dark=new THREE.DataTexture(new Uint8Array([200,200,200,255]),1,1);dark.needsUpdate=true;const items=(house.items||[]).filter(i=>R(i.room)),stairs=house.openings.filter(o=>o.type==='stairs'&&o.path&&house.levels[(o.level||0)+1]);
 const q0=()=>({p:new V3(0,-99,0),R:new V3(1,0,0),U:new V3(0,1,0),F:new V3(0,0,1),f:new THREE.Vector2(1,1),o:new THREE.Vector2(0,0),s:0,k:0});
 const NT=Math.max(1,Math.ceil(Math.sqrt(spots.length)));spots.forEach((p,i)=>p._i=i);const NOH=new THREE.Vector4(1,1,0,0),atlas={value:dark},uNt={value:0},A=[{q:{value:q0()},t:{value:dark},p:null},{q:{value:q0()},t:{value:dark},p:null}],uDoll={value:0},uCov={value:0};
 const setQ=(q,p)=>{const c=G.cam(p),b=G.basis(c);q.p.set(c.x,c.h+LY[R(p.room).level],c.y);q.R.set(...b.R);q.U.set(...b.U);q.F.set(...b.F);q.f.set(c.f,c.f*c.asp);q.s=c.pano?1:0;q.o.set(p._i%NT,Math.floor(p._i/NT));return q};
 const shared=()=>({uMat:{value:0},a0:A[0].q,t0:A[0].t,a1:A[1].q,t1:A[1].t,uDoll,uCov,uAt:atlas,uNt,uHole:{value:NOH},uT:{value:dark},uDet:{value:0}});
 const tex=(src,pano)=>{const t=new THREE.Texture(src);t.needsUpdate=true;t.anisotropy=8;if(pano){t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.wrapS=THREE.RepeatWrapping}return t};
 const groups=house.levels.map((_,i)=>{const g=new THREE.Group();sc.add(g);return g}),meshes=[];
 const skyM=new THREE.Mesh(new THREE.SphereGeometry(150,32,20),new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS(0),side:THREE.BackSide,uniforms:{...shared(),uSky:{value:1},uD:{value:new THREE.Vector2(1,1)},uC:{value:new V3()},uB:{value:dark},uHas:{value:0},uPat:{value:0}}}));sc.add(skyM);

 /* ---- superfícies ---- */
 const med=a=>{a.sort((x,y)=>x-y);return a[a.length>>1]};
 const hits=(a,b,r,me)=>{for(const i of items){if(i.room!==r.id||i===me)continue;let t0=0,t1=.985,ok=true;for(const[o,d,lo,hi]of[[a[0],b[0]-a[0],i.x0,i.x1],[a[1],b[1]-a[1],i.z0,i.z1],[a[2],b[2]-a[2],i.y0,i.y1]]){if(Math.abs(d)<1e-6){if(o<lo||o>hi){ok=false;break}continue}let u=(lo-o)/d,v=(hi-o)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1){ok=false;break}}if(ok&&t1>.01)return true}return false};
 const seen=(k,s,P,r,me)=>{const g=G.project(k.c,P[0],P[1],P[2],k.b);if(g.z<.05||g.u<.01||g.u>.99||g.v<.01||g.v>.99)return null;const d=[P[0]-k.c.x,P[1]-k.c.h,P[2]-k.c.y],l=hyp(...d),f=-(d[0]*s.n[0]+d[1]*s.n[1]+d[2]*s.n[2])/l;if(f<.06)return null;if(k.occ&&G.blocked(r.pts,[k.c.x,k.c.y],[P[0],P[2]]))return null;for(const q of k.mask)if(g.u>q[0]&&g.v>q[1]&&g.u<q[2]&&g.v<q[3])return null;if(hits([k.c.x,k.c.h,k.c.y],P,r,me))return null;g.f=f;g.l=l;return g};
 /* amostra de material: um pedaço limpo de parede ou chão, para repetir onde não há fotografia */
 function patch(s,cams,r,md){if(s.me||!md)return null;let best=null;for(const S of[1.5,1.1,.8])if(!best)for(const k of cams)for(let a=S/2+.1;a<s.w-S/2;a+=.22)for(let b=S/2+(s.k==='wall'?.05:.1);b<s.h-S/2;b+=.22){let ok=true,sm=[0,0,0],v=0,c=[],mf=1,ml=0;for(let i=0;i<49&&ok;i++){const x=a+(i%7/6-.5)*S,y=b+((i/7|0)/6-.5)*S,P=s.at(x,y);if(s.ins&&!s.ins(P)||s.ops&&s.ops.some(o=>x>o.a-.1&&x<o.b+.1&&y>o.c-.1&&y<o.d+.12)){ok=false;break}const g=seen(k,s,P,r);if(!g||g.f<.3){ok=false;break}mf=Math.min(mf,g.f);ml=Math.max(ml,g.l);const o=(Math.min(k.H-1,g.v*k.H|0)*k.W+Math.min(k.W-1,g.u*k.W|0))*4,q=[k.px[o],k.px[o+1],k.px[o+2]].map(z=>z/255);c.push(q);q.forEach((z,i)=>sm[i]+=z/49)}
   if(!ok)continue;for(const q of c)v+=(Math.abs(q[0]-q[2]-sm[0]+sm[2])+Math.abs(q[0]-sm[0])*.5)/49;const e=sm.reduce((t,z,i)=>t+Math.abs(z-md[i]),0)+v*2.2+ml*.03-mf*.15;if(!best||e<best.e)best={e,k,a,b,S}}
  if(!best)return null;const N=256,c=E('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),F=new Float32Array(N*N*3),{k,a,b,S}=best;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const P=s.at(a+((i+.5)/N-.5)*S,b+((j+.5)/N-.5)*S),q=G.project(k.c,P[0],P[1],P[2],k.b),B=k.big,o=(clamp(q.v*B.height|0,0,B.height-1)*B.width+clamp(q.u*B.width|0,0,B.width-1))*4,z=(j*N+i)*3;for(let t=0;t<3;t++)F[z+t]=B.data[o+t]}
  /* tira a luz da fotografia e fica só com a textura */
  const L=9,lo=new Float32Array(L*L*3),ct=new Float32Array(L*L);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=(j*L/N|0)*L+(i*L/N|0);ct[q]++;for(let t=0;t<3;t++)lo[q*3+t]+=F[(j*N+i)*3+t]}for(let q=0;q<L*L;q++)for(let t=0;t<3;t++)lo[q*3+t]/=ct[q];
  const all=[0,1,2].map(t=>{let z=0;for(let q=0;q<L*L;q++)z+=lo[q*3+t]/L/L;return z});for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=clamp((i+.5)*L/N-.5,0,L-1.001),y=clamp((j+.5)*L/N-.5,0,L-1.001),X=x|0,Y=y|0,u=x-X,w=y-Y;for(let t=0;t<3;t++){const l=(lo[(Y*L+X)*3+t]*(1-u)+lo[(Y*L+X+1)*3+t]*u)*(1-w)+(lo[((Y+1)*L+X)*3+t]*(1-u)+lo[((Y+1)*L+X+1)*3+t]*u)*w;im.data[(j*N+i)*4+t]=clamp(F[(j*N+i)*3+t]/Math.max(12,l*.75+all[t]*.25)*127.5,0,255)}im.data[(j*N+i)*4+3]=255}
  g.putImageData(im,0,0);const t=new THREE.Texture(c);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return{t,S,e:best.e}}
 function fill(s,cams,r){const n=30,m=Math.max(6,Math.min(30,Math.round(30*s.h/s.w))),buf=new Float32Array(n*m*4);let hit=[];
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const P=s.at((i+.5)/n*s.w,(j+.5)/m*s.h);if(s.ins&&!s.ins(P))continue;let w=0,c=[0,0,0];
   for(const k of cams){const g=seen(k,s,P,r,s.me);if(!g)continue;const f=g.f,l=g.l;
    const o=(Math.min(k.H-1,g.v*k.H|0)*k.W+Math.min(k.W-1,g.u*k.W|0))*4,q=f/(1+l*.2);w+=q;for(let z=0;z<3;z++)c[z]+=q*k.px[o+z]/255}
   if(w>0){const o=(j*n+i)*4;buf[o]=c[0]/w;buf[o+1]=c[1]/w;buf[o+2]=c[2]/w;buf[o+3]=1;hit.push([buf[o],buf[o+1],buf[o+2]])}}
  if(hit.length<n*m*.04)return null;const md=[0,1,2].map(z=>med(hit.map(h=>h[z])));
  for(let o=0;o<buf.length;o+=4)if(!buf[o+3])for(let z=0;z<3;z++)buf[o+z]=md[z];
  for(let it=0;it<90;it++)for(let j=0;j<m;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4;if(buf[o+3])continue;for(let z=0;z<3;z++){let a=0,k=0;if(i){a+=buf[o-4+z];k++}if(i<n-1){a+=buf[o+4+z];k++}if(j){a+=buf[o-n*4+z];k++}if(j<m-1){a+=buf[o+n*4+z];k++}buf[o+z]=a/k*.985+md[z]*.015}}
  const d=new Uint8Array(n*m*4);for(let o=0;o<d.length;o+=4){for(let z=0;z<3;z++)d[o+z]=buf[o+z]*255;d[o+3]=255}
  const t=new THREE.DataTexture(d,n,m);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return{t,md}}
 const med3=a=>a.length?[0,1,2].map(z=>med(a.map(m=>m[z]))):null;
 /* malha simples a partir de triângulos no espaço */
 const solid=(T,col,lv,mat=0)=>{const P=[],N=[];for(const[a,b,c]of T){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hyp(...n)||1;for(const p of[a,b,c]){P.push(...p);N.push(n[0]/l,n[1]/l,n[2]/l)}}const n=P.length/3,g=new THREE.BufferGeometry();for(const[k,a,z]of[['position',P,3],['normal',N,3],['st',new Array(n*2).fill(1),2],['lo',new Array(n*2).fill(0),2],['kd',new Array(n).fill(0),1]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,z));const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS(0),side:THREE.DoubleSide,uniforms:{...shared(),uSky:{value:0},uD:{value:new THREE.Vector2(2,2)},uC:{value:new V3(...col)},uB:{value:dark},uHas:{value:0},uPat:{value:0},uMat:{value:mat}}}));groups[lv].add(m);return m};
 const beam=(p,q,w,h,s)=>{/* caixa ao longo de p-q, largura w ao longo de s, altura h */const c=[[-1,0],[1,0],[1,1],[-1,1]].map(([a,b])=>e=>[e[0]+s[0]*w/2*a,e[1]+h*b,e[2]+s[1]*w/2*a]),A=c.map(f=>f(p)),B=c.map(f=>f(q)),T=[[A[0],A[2],A[1]],[A[0],A[3],A[2]],[B[0],B[1],B[2]],[B[0],B[2],B[3]]];for(let i=0;i<4;i++){const j=(i+1)%4;T.push([A[i],A[j],B[j]],[A[i],B[j],B[i]])}return T};
 function steps(){for(const o of stairs){const l=o.level||0,[a,b]=o.path,H=LY[l+1]-LY[l],L=hyp(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],s=[-u[1],u[0]],n=Math.round(H/.2),w=o.w,W=[],M=[],at=(d,z,k=0)=>[a[0]+u[0]*d+s[0]*k,LY[l]+z,a[1]+u[1]*d+s[1]*k],g=L/n;
   for(let i=1;i<n;i++)W.push(...beam(at((i-1)*g-.02,i*H/n-.05),at(i*g+.05,i*H/n-.05),w,.05,s));
   for(const k of[-w/2,w/2]){M.push(...beam(at(0,-.12,k*.72),at(L,H-.22,k*.72),.06,.16,s));for(const z of[.45,.9])M.push(...beam(at(0,z+.1,k),at(L,H+z,k),.028,.028,s));for(let i=0;i<=4;i++){const d=i/4*L;M.push(...beam(at(d-.02,d/L*H,k),at(d+.02,d/L*H,k),.028,.98,s))}}
   solid(W,[.58,.42,.29],l,1);solid(M,[.42,.45,.48],l,2);
   if(o.hole){const[x0,y0,x1,y1]=o.hole,p=LY[l]+(roomAt((x0+x1)/2,(y0+y1)/2,l)||{}).h||LY[l]+LH[l],q=LY[l+1],F=[];const c=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];c.forEach((m,i)=>{const z=c[(i+1)%4];F.push([[m[0],p,m[1]],[z[0],p,z[1]],[z[0],q,z[1]]],[[m[0],p,m[1]],[z[0],q,z[1]],[m[0],q,m[1]]])});solid(F,[.8,.78,.74],l)}}}
 /* o que cada câmara vê: distância até à primeira superfície */
 function bakeDepth(){if(!spots.length)return;const S=2048,rt=new THREE.WebGLRenderTarget(S,S,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false}),c=new THREE.PerspectiveCamera(60,1,.05,60),m=new THREE.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;varying vec3 vP;uniform vec4 uHole;void main(){float d=clamp(distance(vP,cameraPosition)/25.,0.,.9999)*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}'});
  const show=groups.map(g=>g.visible);groups.forEach(g=>g.visible=true);skyM.visible=false;const bg=sc.background;sc.background=null;const lines=[];sc.traverse(o=>{if(o.userData.line||o.material&&o.material.uniforms&&o.material.uniforms.uHole&&o.material.uniforms.uHole.value!==NOH){lines.push([o,o.visible])}});
  const t=S/NT|0;gl.setRenderTarget(rt);gl.setClearColor(0xffffff,1);gl.autoClear=false;rt.scissorTest=false;rt.viewport.set(0,0,S,S);gl.clear();sc.overrideMaterial=m;for(const p of spots){if(p.mode==='360'||!p._t)continue;const k=G.cam(p),b=G.basis(k),T=.05*.5/k.f,U=T/k.asp;c.position.set(k.x,k.h+LY[R(p.room).level],k.y);c.up.set(...b.U);c.lookAt(c.position.x+b.F[0],c.position.y+b.F[1],c.position.z+b.F[2]);c.updateMatrixWorld();c.projectionMatrix.makePerspective(-T,T,U,-U,.05,60);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();rt.viewport.set(p._i%NT*S/NT,Math.floor(p._i/NT)*S/NT,S/NT,S/NT);rt.scissor.copy(rt.viewport);rt.scissorTest=true;gl.setRenderTarget(rt);gl.render(sc,c)}
  sc.overrideMaterial=null;gl.setRenderTarget(null);gl.autoClear=true;sc.background=bg;skyM.visible=true;groups.forEach((g,i)=>g.visible=show[i]);m.dispose();atlas.value=rt.texture;uNt.value=NT}
 const TX={};const loadTx=t=>new Promise(ok=>{const im=new Image();im.onload=()=>{const N=im.naturalWidth>700?1024:im.naturalWidth>300?512:256,c=E('canvas');c.width=c.height=N;const g=c.getContext('2d');g.drawImage(im,0,0,N,N);const d=g.getImageData(0,0,N,N),m=[0,0,0];for(let i=0;i<d.data.length;i+=4)for(let z=0;z<3;z++)m[z]+=d.data[i+z]/(N*N);for(let i=0;i<d.data.length;i+=4)for(let z=0;z<3;z++)d.data[i+z]=clamp(d.data[i+z]/m[z]*127.5,0,255);g.putImageData(d,0,0);const x=new THREE.Texture(c);x.flipY=false;x.wrapS=x.wrapT=THREE.RepeatWrapping;x.anisotropy=8;x.needsUpdate=true;TX[t.id]={t:x,S:t.size||1,e:0};ok()};im.onerror=()=>ok();im.src=t.src});
 function build(){const def={};const made=[];
  for(const r of rooms){const y0=LY[r.level],h=r.h||LH[r.level],cx=G.convex(r.pts),pts=r.pts;
   const mine=spots.filter(p=>p.room===r.id&&p._px).slice(0,5),cams=mine.map(p=>({c:{...G.cam(p),h:p.h},b:G.basis(G.cam(p)),px:p._px,W:p._W,H:p._H,occ:!cx,big:p._big,mask:p.mask||[]}));
   const U={};mine.forEach((p,i)=>U['s'+i]={value:p._t});if(mine.length)U.q={value:mine.map(p=>setQ(q0(),p))};
   const fs=FS(mine.length),S=[];const hole=top=>{const o=stairs.find(o=>(o.level||0)===r.level-(top?0:1)&&o.hole&&G.inside(pts,(o.hole[0]+o.hole[2])/2,(o.hole[1]+o.hole[3])/2));return o&&new THREE.Vector4(...o.hole)};
   const tri=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]),bb=G.bbox(pts);
   for(const top of[0,1]){const s={k:top?'ceil':'floor',w:bb[2]-bb[0],h:bb[3]-bb[1],n:[0,top?-1:1,0],at:(a,b)=>[bb[0]+a,top?h:0,bb[1]+b],ins:P=>G.inside(pts,P[0],P[2]),tris:[],hole:hole(top)};
    for(const t of tri)s.tris.push({v:t.map(i=>[pts[i][0],top?h:0,pts[i][1]]),s:t.map(i=>[pts[i][0]-bb[0],pts[i][1]-bb[1]]),k:0});S.push(s)}
   pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],L=hyp(q[0]-p[0],q[1]-p[1]);if(L<.02)return;const u=[(q[0]-p[0])/L,(q[1]-p[1])/L],n=[-u[1],0,u[0]];
    const s={k:'wall',w:L,h,n,at:(a,b,o=0)=>[p[0]+u[0]*a+n[0]*o,b,p[1]+u[1]*a+n[2]*o],tris:[]};
    const quad=(a,b,c,d,k,o=0)=>{if(b-a<.004||d-c<.004)return;const v=[[a,c],[b,c],[b,d],[a,d]],l=[[0,0],[1,0],[1,1],[0,1]];for(const t of[[0,1,2],[0,2,3]])s.tris.push({v:t.map(z=>s.at(v[z][0],v[z][1],o)),s:t.map(z=>v[z]),l:t.map(z=>l[z]),k})};
    const ops=[];for(const K of links)for(const sd of K.sides)if(sd.r===r&&sd.i===i){const o=K.o,a=clamp(sd.t-o.w/2,.02,L),b=clamp(sd.t+o.w/2,0,L-.02);if(b-a>.15)ops.push({a,b,c:o.type==='window'?o.z0??.95:0,d:Math.min(o.z1??2.05,h-.03),t:o.type==='window'?1:K.sides.length<2?3:0})}
    ops.sort((a,b)=>a.a-b.a);let c=0;for(const o of ops){if(o.a<c-.001)continue;quad(c,o.a,0,h,0);quad(o.a,o.b,0,o.c,0);quad(o.a,o.b,o.d,h,0);if(o.t)quad(o.a,o.b,o.c,o.d,o.t);const g=.06,e=.012;quad(o.a-g,o.a,o.c?o.c-g:0,o.d+g,2,e);quad(o.b,o.b+g,o.c?o.c-g:0,o.d+g,2,e);quad(o.a,o.b,o.d,o.d+g,2,e);if(o.c)quad(o.a,o.b,o.c-g,o.c,2,e);c=o.b}
    quad(c,L,0,h,0);s.ops=ops;S.push(s)});
   for(const it of items)if(it.room===r.id){const{x0,x1,y0,y1,z0,z1}=it,f=(w,hh,n,at)=>{const s={k:'item',w,h:hh,n,at,tris:[],me:it};for(const t of[[0,1,2],[0,2,3]]){const v=[[0,0],[w,0],[w,hh],[0,hh]];s.tris.push({v:t.map(z=>at(v[z][0],v[z][1])),s:t.map(z=>v[z]),k:0})}S.push(s)};
     f(x1-x0,y1-y0,[0,1,0],(a,b)=>[x0+a,z1,y0+b]);if(z0>.05)f(x1-x0,y1-y0,[0,-1,0],(a,b)=>[x0+a,z0,y0+b]);f(x1-x0,z1-z0,[0,0,-1],(a,b)=>[x0+a,z0+b,y0]);f(x1-x0,z1-z0,[0,0,1],(a,b)=>[x0+a,z0+b,y1]);f(y1-y0,z1-z0,[-1,0,0],(a,b)=>[x0,z0+b,y0+a]);f(y1-y0,z1-z0,[1,0,0],(a,b)=>[x1,z0+b,y0+a])}
   for(const s of S){s.f=cams.length?fill(s,cams,r):null;if(s.f&&s.k!=='item')s.pt=patch(s,cams,r,s.f.md);if(s.f)(def[s.k]=def[s.k]||[]).push(s.f.md)}
   made.push({r,y0,h,S,U,fs})}
  const pts=made.flatMap(m=>m.S.filter(s=>s.pt).map(s=>({k:s.k,r:m.r,t:s.pt}))),pick=(k,r)=>{const c=pts.filter(p=>p.k===k),b=a=>a.sort((x,y)=>x.t.e-y.t.e)[0];const z=b(c.filter(p=>p.r===r))||(k==='wall'&&!spots.some(p=>p.room===r.id)&&r.wall?null:b(c.filter(p=>p.r.level===r.level))||b(c));return z&&z.t};
  const avg=k=>def[k]?[0,1,2].map(z=>med(def[k].map(m=>m[z]))):null;
  for(const{r,y0,S,U,fs}of made){const im=med3(S.filter(s=>s.k==='item'&&s.f).map(s=>s.f.md));for(const s of S){const lk=r.look||{},own=s.k==='item'?null:s.k==='ceil'?(lk.ceil?0:null):lk[s.k]===''?0:lk[s.k]?TX[lk[s.k]]:null,dt=s.k==='item'?null:own===0?null:own||pick(s.k,r),sib=s.me&&med3(S.filter(z=>z.me===s.me&&z.f).map(z=>z.f.md));const P=[],N=[],st=[],lo=[],kd=[];
    for(const t of s.tris){let v=t.v,o=[0,1,2];const e=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],a=e(v[0],v[1]),b=e(v[0],v[2]),c=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];if(c[0]*s.n[0]+c[1]*s.n[1]+c[2]*s.n[2]<0)o=[0,2,1];
     for(const i of o){P.push(v[i][0],v[i][1]+y0,v[i][2]);N.push(...s.n);st.push(...t.s[i]);lo.push(...(t.l?t.l[i]:[0,0]));kd.push(t.k)}}
    const g=new THREE.BufferGeometry();for(const[k,a,z]of[['position',P,3],['normal',N,3],['st',st,2],['lo',lo,2],['kd',kd,1]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,z));
    const pt=PAT[r.floor]||PAT.madeira;let C=s.k==='floor'?(lk.floorc?hex(lk.floorc):r.tint?hex(r.tint):r.floor?hex(pt[1]):avg('floor')||hex(pt[1])):s.k==='ceil'?(lk.ceil?hex(lk.ceil):avg('ceil')||[.95,.94,.92]):s.k==='item'?(s.me.color?hex(s.me.color):(sib||im||[.4,.36,.32]).map(z=>z*.86)):lk.wallc?hex(lk.wallc):r.wall?hex(r.wall):avg('wall')||[.93,.91,.87];
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:{...shared(),...U,uSky:{value:0},uD:{value:new THREE.Vector2(s.w,s.h)},uC:{value:new V3(...C)},uB:{value:s.f?s.f.t:dark},uHas:{value:s.f&&!(s.k==='ceil'&&lk.ceil)&&!(s.k==='floor'&&lk.floorc)?1:0},uPat:{value:s.k==='floor'&&!(dt||s.f)?pt[0]:s.k==='ceil'&&lk.ceil&&parseInt(lk.ceil.slice(1,3),16)<130?1:0},uT:{value:dt?dt.t:dark},uDet:{value:dt?dt.S:0},uHole:{value:s.hole||NOH}}}));
    m.userData={r,k:s.k};groups[r.level].add(m);meshes.push(m)}}
  steps();bakeDepth();
  /* passagens com espessura de parede */
  for(const K of links)if(K.sides.length===2&&K.o.type!=='window'){const[a,b]=K.sides,o=K.o,y=LY[o.level||0],at=s=>{const p=s.r.pts[s.i];return[p[0]+s.u[0]*s.t,p[1]+s.u[1]*s.t]},pa=at(a),pb=at(b),D=hyp(pa[0]-pb[0],pa[1]-pb[1]);if(D<.02)continue;
    const h=(o.z1||2.05),w=o.w/2,u=a.u,c=(p,s,z)=>new V3(p[0]+u[0]*w*s,y+z,p[1]+u[1]*w*s),g=new THREE.BufferGeometry(),P=[];const qd=(i,j,k,l)=>P.push(...[i,j,k,i,k,l].flatMap(v=>[v.x,v.y,v.z]));
    qd(c(pa,-1,0),c(pa,1,0),c(pb,1,0),c(pb,-1,0));qd(c(pa,-1,0),c(pb,-1,0),c(pb,-1,h),c(pa,-1,h));qd(c(pa,1,0),c(pb,1,0),c(pb,1,h),c(pa,1,h));qd(c(pa,-1,h),c(pa,1,h),c(pb,1,h),c(pb,-1,h));
    const n=P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(n*3).fill(.57),3));g.setAttribute('st',new THREE.Float32BufferAttribute(new Array(n*2).fill(1),2));g.setAttribute('lo',new THREE.Float32BufferAttribute(new Array(n*2).fill(0),2));g.setAttribute('kd',new THREE.Float32BufferAttribute(new Array(n).fill(2),1));
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS(0),side:THREE.DoubleSide,uniforms:{...shared(),uSky:{value:0},uD:{value:new THREE.Vector2(2,2)},uC:{value:new V3(.5,.35,.23)},uB:{value:dark},uHas:{value:0},uPat:{value:0}}}));groups[o.level||0].add(m)}
  for(const r of rooms){const y=LY[r.level]+(r.h||LH[r.level]),v=[];r.pts.forEach((p,i)=>{const q=r.pts[(i+1)%r.pts.length];v.push(p[0],y,p[1],q[0],y,q[1])});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xf3f2ee}));l.userData.line=1;l.visible=false;groups[r.level].add(l)}
 }
 const signs=[],signG=new THREE.Group();let clk=0;sc.add(signG);
 /* ---- navegação ---- */
 const st={x:0,y:0,h:1.55,yaw:0,pitch:0,fov:68,lv:0,room:null,spot:null,doll:false};let fly=null,dirty=true,dead=false,tour=null;
 const orb={a:2.2,e:.95,d:14,t:new V3()};const all=house.rooms.length?G.bbox(rooms.flatMap(r=>r.pts)):[0,0,4,4];orb.t.set((all[0]+all[2])/2,0,(all[1]+all[3])/2);orb.d=hyp(all[2]-all[0],all[3]-all[1])*1.32+2+(acc-LH[0])*.9;orb.t.y=(acc-LH[0])*.4;
 const roomAt=(x,y,l)=>rooms.find(r=>r.level===l&&G.inside(r.pts,x,y));
 const doors=links.filter(k=>k.sides.length===2&&k.o.type!=='window');
 /* onde se pode pôr os pés: grelha de 10 cm por piso, com móveis e paredes */
 const CS=.1,grid=house.levels.map((_,l)=>{const rs=rooms.filter(r=>r.level===l);if(!rs.length)return null;const b=G.bbox(rs.flatMap(r=>r.pts)),x0=b[0]-.3,y0=b[1]-.3,W=Math.ceil((b[2]-x0+.3)/CS),H=Math.ceil((b[3]-y0+.3)/CS),c=new Float32Array(W*H);
  const bx=items.filter(i=>R(i.room).level===l&&i.z0<1.7).map(i=>[i.x0,i.y0,i.x1,i.y1]);for(const o of stairs){if((o.level||0)===l-1&&o.hole)bx.push(o.hole);if((o.level||0)===l){const[p,q]=o.path,L=hyp(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],e=.55,m=[p[0]+u[0]*L*e,p[1]+u[1]*L*e],w=o.w/2;bx.push([Math.min(p[0]+u[0]*.1,m[0])-Math.abs(u[1])*w,Math.min(p[1]+u[1]*.1,m[1])-Math.abs(u[0])*w,Math.max(p[0]+u[0]*.1,m[0])+Math.abs(u[1])*w,Math.max(p[1]+u[1]*.1,m[1])+Math.abs(u[0])*w])}}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+(i+.5)*CS,y=y0+(j+.5)*CS;let d=-1,dr=false;const r=roomAt(x,y,l);if(r){d=9;r.pts.forEach((p,k)=>d=Math.min(d,G.seg([x,y],p,r.pts[(k+1)%r.pts.length]).d))}
   for(const k of doors){if((k.o.level||0)!==l)continue;const q=[x-k.o.x,y-k.o.y],a=Math.abs(q[0]*k.u[0]+q[1]*k.u[1]),n=Math.abs(q[0]*k.u[1]-q[1]*k.u[0]);if(n<.45&&a<k.o.w/2-.12){d=Math.max(d,.22+(k.o.w/2-a)*.5);dr=true}}
   let f=9;for(const q of bx)f=Math.min(f,hyp(Math.max(q[0]-x,0,x-q[2]),Math.max(q[1]-y,0,y-q[3])));if(f<=.001)d=-1;else if(!dr||f<.05)d=Math.min(d,f);
   c[j*W+i]=d<.2?0:1+Math.max(0,.55-d)*5}return{x0,y0,W,H,c}});
 const cell=(l,x,y)=>{const g=grid[l];if(!g)return-1;const i=Math.floor((x-g.x0)/CS),j=Math.floor((y-g.y0)/CS);return i<0||j<0||i>=g.W||j>=g.H?-1:j*g.W+i},pos=(l,k)=>{const g=grid[l];return[g.x0+(k%g.W+.5)*CS,g.y0+((k/g.W|0)+.5)*CS]};
 const free=(l,x,y)=>{const k=cell(l,x,y);return k>=0&&grid[l].c[k]>0},walk=(x,y)=>free(st.lv,x,y)||(!free(st.lv,st.x,st.y)&&!!roomAt(x,y,st.lv));
 /* sítio livre mais próximo, de preferência na mesma divisão e com espaço à volta */
 const stand=(l,x,y,r)=>{const g=grid[l];if(!g)return[x,y];let b=null,bd=1e9;for(let k=0;k<g.c.length;k++)if(g.c[k]){const p=pos(l,k),d=hyp(p[0]-x,p[1]-y)+(g.c[k]-1)*.12+(r&&!G.inside(r.pts,p[0],p[1])?3:0);if(d<bd){bd=d;b=p}}return b||[x,y]};
 function path(l,a,b){const g=grid[l],s=cell(l,...stand(l,a[0],a[1])),e=cell(l,...stand(l,b[0],b[1]));if(!g||s<0||e<0)return null;const D=new Float64Array(g.c.length).fill(1e9),F=new Int32Array(g.c.length).fill(-1),h=[[0,s]],E2=pos(l,e),push=x=>{h.push(x);let i=h.length-1;while(i){const p=i-1>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop=()=>{const t=h[0],z=h.pop();if(h.length){h[0]=z;let i=0;for(;;){let m=i;for(const c of[2*i+1,2*i+2])if(c<h.length&&h[c][0]<h[m][0])m=c;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}}return t};D[s]=0;
  while(h.length){const[,k]=pop();if(k===e)break;const X=k%g.W,Y=k/g.W|0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const x=X+i,y=Y+j;if(x<0||y<0||x>=g.W||y>=g.H)continue;const n=y*g.W+x;if(!g.c[n]||(i&&j&&(!g.c[Y*g.W+x]||!g.c[y*g.W+X])))continue;const d=D[k]+(i&&j?1.414:1)*g.c[n];if(d<D[n]){D[n]=d;F[n]=k;const p=pos(l,n);push([d+hyp(p[0]-E2[0],p[1]-E2[1])/CS,n])}}}
  if(D[e]>=1e9)return null;const o=[];for(let k=e;k>=0;k=F[k])o.unshift(pos(l,k));return o}
 /* percurso entre pisos: pontos [x, altura do chão, y, piso, na escada] */
 function trail(a,b){const at=l=>p=>[p[0],LY[l],p[1],l,0];if(a.lv===b.lv){const p=path(a.lv,[a.x,a.y],[b.x,b.y]);return p&&p.map(at(a.lv))}const up=b.lv>a.lv,l=up?a.lv:a.lv-1,o=stairs.find(o=>(o.level||0)===l);if(!o)return null;const[f,t]=o.path,[s,e]=up?[f,t]:[t,f],p=path(a.lv,[a.x,a.y],s),nl=up?l+1:l,q=trail({x:e[0],y:e[1],lv:nl},b);if(!p||!q)return null;const m=[];for(let i=0;i<=24;i++){const k=i/24,z=LY[a.lv]+(LY[nl]-LY[a.lv])*k;m.push([s[0]+(e[0]-s[0])*k,z,s[1]+(e[1]-s[1])*k,k<.5?a.lv:nl,1])}return[...p.map(at(a.lv)),...m,...q]}
 /* o caminhante: anda, abranda, olha para onde vai e depois para a divisão. stops=[{x,y,lv,yaw,pan,dwell}] */
 function stroll(stops,o={}){const DT=1/30,V=o.speed||1.02,X=[],Y=[],Z=[],W=[],Pi=[],Lv=[],Mv=[],ev=[];let yaw=stops[0].yaw;const put=(p,y,pi,m)=>{X.push(p[0]);Y.push(p[1]);Z.push(p[2]);W.push(y);Pi.push(pi);Lv.push(p[3]);Mv.push(m)};
  const near=(a,b)=>a+ang(a,b);const look=(p,s)=>{/* parado a olhar em volta, a dar um passo */const n=Math.max(1,Math.round(s.dwell/DT)),a=s.yaw/57.2958,f=Math.min(s.step??.45,s.dwell*.2),q0=p.slice();let m=0;for(let d=.1;d<=f;d+=.1){if(!free(p[3],p[0]+Math.cos(a)*d,p[2]+Math.sin(a)*d))break;m=d}ev.push({i:X.length,s});for(let i=0;i<n;i++){const k=i/n,w=s.pan?s.pan[0]+(s.pan[1]-s.pan[0])*ease(clamp(k*1.1-.05,0,1)):0,e=ease(k)*m,q=[q0[0]+Math.cos(a)*e,q0[1],q0[2]+Math.sin(a)*e,q0[3]];yaw=near(yaw,s.yaw+w);put(q,yaw,-5,m>.1?.25:0);p=q}return p};
  let p=[stops[0].x,LY[stops[0].lv],stops[0].y,stops[0].lv];p=look(p,stops[0]);
  for(let i=1;i<stops.length;i++){const s=stops[i],t=trail({x:p[0],y:p[2],lv:p[3]},s);if(!t){p=[s.x,LY[s.lv],s.y,s.lv];ev.push({i:X.length,cut:1});p=look(p,s);continue}const Q=[p,...t,[s.x,LY[s.lv],s.y,s.lv,0]],L=[0];for(let j=1;j<Q.length;j++)L[j]=L[j-1]+hyp(Q[j][0]-Q[j-1][0],Q[j][2]-Q[j-1][2]);const T=L[L.length-1];const on=d=>{let j=1;while(j<Q.length-1&&L[j]<d)j++;const k=clamp((d-L[j-1])/Math.max(1e-6,L[j]-L[j-1]),0,1),a=Q[j-1],b=Q[j];return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,k<.5?a[3]:b[3],b[4]]};
   /* virar-se antes de arrancar */if(T>.5){const g=on(.9),h=Math.atan2(g[2]-p[2],g[0]-p[0])*57.2958,d=ang(yaw,h),n=Math.round(Math.max(0,Math.abs(d)-35)/125/DT),y0=yaw;for(let j=0;j<n;j++){yaw=y0+d*.8*ease((j+1)/n);put(p,yaw,-4,0)}}
   const tgt=s.yaw+(s.pan?s.pan[0]:0);for(let d=0;d<T;){const q=on(d),g=on(Math.min(T,d+1.15)),far=hyp(g[0]-q[0],g[2]-q[2]);let h=far>.25?Math.atan2(g[2]-q[2],g[0]-q[0])*57.2958:yaw;const z=clamp((1.7-(T-d))/1.5,0,1);h=near(yaw,h);h+=ang(h,tgt)*ease(z);yaw=near(yaw,h);const st0=q[4],dz=on(Math.min(T,d+.5))[1]-q[1];put(q,yaw,st0?dz>0?9:-19:-5,1);d+=V*(st0?.72:1)*(T-d<.5?.75:1)*DT;p=[q[0],q[1],q[2],q[3]]}p=[s.x,LY[s.lv],s.y,s.lv];p=look(p,s)}
  const n=X.length,cuts=new Set(ev.filter(e=>e.cut).map(e=>e.i)),sm=(a,s)=>{const r=Math.ceil(s/DT*2.6),w=[];for(let i=-r;i<=r;i++)w.push(Math.exp(-.5*(i*DT/s)**2));return a.map((_,i)=>{let t=0,k=0;for(let j=-r;j<=r;j++){const q=clamp(i+j,0,n-1);let bad=false;for(const c of cuts)if((i<c)!==(q<c))bad=true;if(bad)continue;t+=a[q]*w[j+r];k+=w[j+r]}return t/k})};
  const x=sm(X,.3),y=sm(Y,.22),z=sm(Z,.3),w=sm(sm(W,.38),.2),pi=sm(Pi,.6),mv=sm(Mv,.3);let ph=0;const PH=mv.map(m=>ph+=m*DT*1.85*6.2832/2);
  return{T:(n-1)*DT,ev:ev.filter(e=>e.s).map(e=>({t:e.i*DT,s:e.s})),at(t){const f=clamp(t/DT,0,n-1.001),i=f|0,k=f-i,j=Math.min(n-1,i+1),c=cuts.has(j)?0:k,m=a=>a[i]+(a[j]-a[i])*c,b=m(mv),q=m(PH),tt=t;return{x:m(x),Y:m(y)+(o.eye||1.56)+Math.abs(Math.sin(q))*.026*b-.013*b+Math.sin(tt*.9)*.003,y:m(z),lv:Lv[i],yaw:m(w)+Math.sin(q)*.42*b+Math.sin(tt*.63)*.35,pitch:m(pi)+Math.sin(q*2+.6)*.22*b+Math.sin(tt*.81+1)*.22,roll:Math.cos(q)*.28*b,side:Math.sin(q)*.014*b}}}}
 const pose=(p,fov)=>{const a=p.yaw/57.2958;Object.assign(st,{x:p.x-Math.sin(a)*(p.side||0),y:p.y+Math.cos(a)*(p.side||0),Y:p.Y,h:p.Y-LY[p.lv],lv:p.lv,yaw:p.yaw,pitch:p.pitch-(cam.aspect<1?5:0),roll:p.roll||0,fov:fov||walkFov(),shift:0,walk:1,spot:null});dirty=true};
 const walkFov=()=>cam.aspect<.7?70:cam.aspect<1?66:58;
 /* paragens da visita: uma ou duas por divisão, no sítio livre mais perto de cada fotografia */
 function stopsOf(seq,o={}){const out=[],ext=links.filter(k=>k.sides.length===1&&k.o.type==='door');const dr=o.door!==false&&seq.length&&ext.find(k=>(k.o.level||0)===(house.start?.level??0));const back=p=>{const r=R(p.room),a=p.yaw/57.2958;let b=p.stand?stand(r.level,...p.stand):stand(r.level,p.x,p.y,r);return{x:b[0],y:b[1],lv:r.level,r,p}};
  if(dr&&o.enter&&house.start&&house.start.door){const r=dr.sides[0].r,n=[-dr.u[1],dr.u[0]],s=stand(r.level,dr.o.x+n[0]*.55,dr.o.y+n[1]*.55,r);out.push({x:s[0],y:s[1],lv:r.level,r,yaw:Math.atan2(n[1],n[0])*57.2958,pan:[0,0],dwell:.5,step:.3})}
  for(const p of seq){const q=back(p),hf=p.mode==='360'?60:Math.atan(.5/p.f)*57.2958,m=walkFov()/2*Math.min(1.5,cam.aspect),free2=Math.max(20,hf-m*.75),pr=out[out.length-1];let a=-free2,b=free2;if(p.mode==='360'){a=-110;b=110}if(p.pan)[a,b]=p.pan;if(pr&&pr.x!=null){const h=Math.atan2(q.y-pr.y,q.x-pr.x)*57.2958;if(Math.abs(ang(h,p.yaw+b))<Math.abs(ang(h,p.yaw+a)))[a,b]=[b,a]}out.push({...q,yaw:p.yaw,pan:[a,b],dwell:clamp(1.2+Math.abs(b-a)/26,1.6,4)})}return out}
 function route(a,b){if(!a||!b||a===b)return[];const Q=[a],from=new Map([[a,null]]);while(Q.length){const c=Q.shift();if(c===b)break;for(const k of doors){const[s,t]=k.sides,n=s.r===c?t.r:t.r===c?s.r:null;if(n&&!from.has(n)){from.set(n,{c,k});Q.push(n)}}}if(!from.has(b))return null;const o=[];let c=b;while(from.get(c)){o.unshift([from.get(c).k.o.x,from.get(c).k.o.y]);c=from.get(c).c}return o}
 const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t),ang=(a,b)=>((b-a)%360+540)%360-180;
 const fitFov=p=>{const c=G.cam(p);if(c.pano)return 70;const a=cam.aspect,hh=.5/c.f,vv=hh/c.asp;return clamp(2*Math.atan(Math.min(vv,hh/a)*.97)*57.2958,28,85)};
 const roamFov=()=>cam.aspect<.8?78:64;
 function slot(p){let i=A.findIndex(a=>a.p===p);if(i>=0)return i;i=A.findIndex(a=>a.p!==st.spot);if(i<0)i=0;const a=A[i];if(a.full)a.full.dispose();a.p=p;a.full=null;setQ(a.q.value,p);a.t.value=p._t;a.q.value.k=0;
  const im=new Image();im.onload=()=>{if(a.p!==p||dead)return;a.full=tex(im,p.mode==='360');a.t.value=a.full;dirty=true;a.ok&&a.ok()};im.onerror=()=>a.ok&&a.ok();im.src=p.src;return i}
 const hold=async p=>{const a=A[slot(p)];if(!a.full)await new Promise(r=>{a.ok=r;setTimeout(r,8000)})};
function go(t){/* {x,y,lv,h,yaw,pitch,fov,spot} */
  if(st.doll)doll(false,true);const lv=t.lv??st.lv;if(t.spot)slot(t.spot);const from={...st},to={x:t.x,y:t.y,yaw:t.yaw??null,pitch:t.pitch??-3,h:t.h??1.55,fov:t.fov??roamFov()};const way=calm?null:trail({x:st.x,y:st.y,lv:st.lv},{x:t.x,y:t.y,lv});
  st.spot=null;st.walk=0;if(!way){Object.assign(st,{x:to.x,y:to.y,h:to.h,yaw:to.yaw??st.yaw,pitch:to.pitch,fov:to.fov,lv,spot:t.spot||null,Y:null,roll:0});fly=null;hud();dirty=true;t.done&&setTimeout(t.done,0);return}
  const len=way.reduce((s,p,i)=>i?s+hyp(p[0]-way[i-1][0],p[2]-way[i-1][2]):0,0),last=way[Math.max(0,way.length-12)];if(to.yaw==null)to.yaw=len>.6?Math.atan2(t.y-last[2],t.x-last[0])*57.2958:st.yaw;
  const pl=stroll([{x:st.x,y:st.y,lv:st.lv,yaw:st.yaw,dwell:.05,step:0},{x:t.x,y:t.y,lv,yaw:to.yaw,dwell:.35,step:0}],{speed:clamp(1.1+len*.13,1.2,2.6),eye:1.55});fly={t:0,pl,from,to,lv,spot:t.spot||null,done:t.done};hud();dirty=true}
 const goSpot=(p,done)=>go({x:p.x,y:p.y,h:p.h,yaw:p.yaw,pitch:p.mode==='360'?0:p.pitch,fov:fitFov(p),spot:p,lv:R(p.room).level,done});
 const goRoom=(r,done)=>{const s=spots.filter(p=>p.room===r.id);if(s.length){let b=s[0];if(st.room&&st.room!==r){const w=route(roomAt(st.x,st.y,st.lv),r),d=w&&w.length?w[w.length-1]:null;if(d)b=s.slice().sort((a,b)=>hyp(a.x-d[0],a.y-d[1])-hyp(b.x-d[0],b.y-d[1]))[0]}return goSpot(b,done)}const c=G.center(r.pts);go({x:c[0],y:c[1],lv:r.level,done})};
 function doll(on,now){if(on===st.doll)return;st.doll=on;stop();const a={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov};if(on){st.spot=null;fly=null}blend=now||calm?null:{t:0,a};hud();dirty=true}
 let blend=null;
 function place(){if(st.doll){const a=orb.a,e=orb.e;const z=cam.aspect<1?orb.d*1.15:orb.d;cam.position.set(orb.t.x+Math.cos(a)*Math.cos(e)*z,orb.t.y+Math.sin(e)*z,orb.t.z+Math.sin(a)*Math.cos(e)*z);cam.fov=cam.aspect<1?58:42;cam.lookAt(orb.t)}
  else{const y=st.yaw/57.2958,p=st.pitch/57.2958;cam.position.set(st.x,st.Y??LY[st.lv]+st.h,st.y);cam.fov=st.fov;cam.up.set(0,1,0);cam.lookAt(cam.position.x+Math.cos(y)*Math.cos(p),cam.position.y+Math.sin(p),cam.position.z+Math.sin(y)*Math.cos(p));if(st.roll)cam.rotateZ(st.roll/57.2958)}
  if(blend){const t=ease(Math.min(1,blend.t)),p=cam.position.clone(),q=cam.quaternion.clone();cam.position.lerpVectors(blend.a.p,p,t);cam.quaternion.slerpQuaternions(blend.a.q,q,t);cam.fov=blend.a.f+(cam.fov-blend.a.f)*t}cam.updateProjectionMatrix();cam.updateMatrixWorld()}
 function step(dt){if(dead)return;
  if(fly&&fly.tour){const f=fly;f.t+=dt;const p=f.pl.at(f.t);pose(p);const w=clamp(f.t/.8,0,1);if(w<1){const e=ease(w);st.fov=f.from.fov+(st.fov-f.from.fov)*e;st.pitch=f.from.pitch+(st.pitch-f.from.pitch)*e;st.Y=LY[f.from.lv]+f.from.h+(st.Y-LY[f.from.lv]-f.from.h)*e;st.yaw=f.from.yaw+ang(f.from.yaw,st.yaw)*e;st.x=f.from.x+(st.x-f.from.x)*e;st.y=f.from.y+(st.y-f.from.y)*e}if(f.t>=f.pl.T){fly=null;stop();end()}}
  else if(fly){const f=fly;f.t+=dt;const T=f.pl.T,t=Math.min(1,f.t/T),a=f.pl.at(f.t),e=ease(t),i=clamp(f.t/.5,0,1),z=clamp((T-f.t)/.7,0,1);pose(a);st.fov=f.from.fov+(f.to.fov-f.from.fov)*e;const A0=(u,v,k)=>u+(v-u)*k,ei=ease(i),ez=ease(1-z);st.x=A0(f.from.x,st.x,ei);st.y=A0(f.from.y,st.y,ei);st.Y=A0(LY[f.from.lv]+f.from.h,st.Y,ei);st.pitch=A0(f.from.pitch,st.pitch,ei);st.x=A0(st.x,f.to.x,ez);st.y=A0(st.y,f.to.y,ez);st.Y=A0(st.Y,LY[f.lv]+f.to.h,ez);st.pitch=A0(st.pitch,f.to.pitch,ez);st.yaw+=ang(st.yaw,f.to.yaw)*ez;st.roll*=1-ez;
   if(t>=1){Object.assign(st,{...f.to,lv:f.lv,spot:f.spot,Y:null,roll:0,walk:0});fly=null;hud();f.done&&f.done()}dirty=true}
  if(blend){blend.t+=dt/1.1;if(blend.t>=1)blend=null;dirty=true}
  if(keys.size&&!st.doll){const f=(keys.has('f')?1:0)-(keys.has('b')?1:0),l=(keys.has('r')?1:0)-(keys.has('l')?1:0),z=(keys.has('sr')?1:0)-(keys.has('sl')?1:0);st.yaw+=l*75*dt;const a=st.yaw/57.2958,v=1.7*dt,nx=st.x+(Math.cos(a)*f-Math.sin(a)*z)*v,ny=st.y+(Math.sin(a)*f+Math.cos(a)*z)*v;if(walk(nx,ny)){st.x=nx;st.y=ny}else if(walk(nx,st.y))st.x=nx;else if(walk(st.x,ny))st.y=ny;if(f||z){st.spot=null;st.fov+=(roamFov()-st.fov)*Math.min(1,dt*2)}hudSoft();dirty=true}
  if(signLive&&!calm){clk+=dt;dirty=true}if(dirty){dirty=false;draw()}recCheck(dt)}
 /* uma placa por sentido de passagem, com o nome da divisão para onde se vai */
 function signTex(name){const W=1024,H=512,c=E('canvas'),x=c.getContext('2d');c.width=W;c.height=H;const words=String(name).split(' ');let z=170,ls=[name];const F=z=>`500 ${z}px Poppins,system-ui,sans-serif`,wd=(t,z)=>{x.font=F(z);return x.measureText(t).width};while(z>96&&wd(name,z)>W*.84)z-=4;if(wd(name,z)>W*.84&&words.length>1){let b=1e9;for(let i=1;i<words.length;i++){const l=[words.slice(0,i).join(' '),words.slice(i).join(' ')],m=Math.max(wd(l[0],100),wd(l[1],100));if(m<b){b=m;ls=l}}z=112}while(z>40&&Math.max(...ls.map(l=>wd(l,z)))>W*.86)z-=3;
  const lay=(blur)=>{const c2=E('canvas');c2.width=W;c2.height=H;const g=c2.getContext('2d');if(blur){g.shadowColor='#fff';g.shadowBlur=blur}g.fillStyle='#fff';g.font=F(z);g.textAlign='center';g.textBaseline='middle';const y0=ls.length>1?H*.55:H*.56;ls.forEach((l,i)=>g.fillText(l,W/2,y0+(i-(ls.length-1)/2)*z*1.08));return g.getImageData(0,0,W,H).data},A=lay(0),Bl=lay(34);
  const m=E('canvas');m.width=W;m.height=H;const g=m.getContext('2d');g.lineCap='round';g.lineWidth=7;const ey=ls.length>1?H*.22:H*.25;g.strokeStyle='#00f';g.beginPath();g.moveTo(W/2-24,ey-19);g.lineTo(W/2+24,ey+19);g.stroke();g.globalCompositeOperation='lighter';g.strokeStyle='#0f0';g.beginPath();g.moveTo(W/2+24,ey-19);g.lineTo(W/2-24,ey+19);g.stroke();const M=g.getImageData(0,0,W,H).data;
  const o=x.createImageData(W,H);for(let i=0;i<o.data.length;i+=4){o.data[i]=A[i+3];o.data[i+1]=Math.min(255,Bl[i+3]*.8*(1-A[i+3]/255)+M[i+1]*1.3);o.data[i+2]=M[i+2];o.data[i+3]=255}x.putImageData(o,0,0);const t=new THREE.Texture(c);t.needsUpdate=true;t.anisotropy=8;return t}
 function buildSigns(){if(opt.signs===false)return;const tx={};const add=(q,n,w,h,y,from,to,up)=>{if(/patamar|escada|corredor/i.test(to.name))return;/* q ponto no chão, n para quem chega */const f=[-n[0],-n[1]],rt=[-f[1],f[0]],g=new THREE.BufferGeometry(),v=[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]];g.setAttribute('position',new THREE.Float32BufferAttribute(v.flatMap(([a,b])=>[q[0]+rt[0]*a*w/2,y+.012+b*h,q[1]+rt[1]*a*w/2]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(v.flatMap(([a,b])=>[(a+1)/2,b]),2));
   const P=Math.min(w*.94,1.35),m=new THREE.Mesh(g,new THREE.ShaderMaterial({vertexShader:HV,fragmentShader:HF,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uTx:{value:tx[to.id]=tx[to.id]||signTex(to.name)},uS:{value:new THREE.Vector2(w,h)},uC:{value:new THREE.Vector2(0,Math.min(1.5,h-.45))},uP:{value:P},uA:{value:0},uO:{value:0},uT:{value:0}}}));m.visible=false;m.renderOrder=5;signG.add(m);signs.push({m,q,n,rt,w,P,y,from,to,up,a:0})};
  for(const K of doors){const[a,b]=K.sides,o=K.o,w=o.w-.02,h=Math.min((o.z1||2.05)-.03,2.2);for(const[s,t]of[[a,b],[b,a]])add([o.x,o.y],[-s.u[1],s.u[0]],w,h,LY[s.r.level],s.r,t.r,0)}
  for(const o of stairs){const l=o.level||0,[p,q]=o.path,L=hyp(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],lo=roomAt(p[0]-u[0]*.1,p[1]-u[1]*.1,l)||roomAt(p[0],p[1],l),hi=roomAt(q[0]-u[0]*.1,q[1]-u[1]*.1,l+1)||roomAt(q[0],q[1],l+1);if(hi)add([q[0]-u[0]*.12,q[1]-u[1]*.12],[-u[0],-u[1]],o.w,2.1,LY[l+1],lo,hi,1);if(lo)add(p,u,o.w,2.1,LY[l],hi,lo,-1)}}
 function signsAt(){const c=cam.position,Y=c.y,r=st.room;let any=false;for(const s of signs){const u=s.m.material.uniforms,dx=c.x-s.q[0],dz=c.z-s.q[1],d=dx*s.n[0]+dz*s.n[1],lat=dx*s.rt[0]+dz*s.rt[1],D=hyp(d,Math.max(0,Math.abs(lat)-s.w/2));let a=0;
   if(!st.doll&&!blend&&d>.03){if(s.up===1){if(Math.abs(lat)<s.w*.8&&Y>LY[s.from?s.from.level:st.lv]+1.75)a=clamp((3.1-D)/.9,0,1)}else if(s.up===-1){if(Math.abs(lat)<s.w*.8&&Y>s.y+1.75)a=clamp((2.9-D)/.9,0,1)}else if(roomAt(c.x,c.z,st.lv)===s.from)a=clamp((4.3-D)/1.1,0,1)*clamp((d/(D+.01)-.12)/.2,0,1)}
   s.a=a;s.m.visible=a>0;if(a>0){any=true;u.uA.value=a;u.uO.value=clamp((.8-d)/.72,0,1)*clamp((s.w*.75+.5-Math.abs(lat))/.4,0,1);u.uC.value.x=clamp(lat,-(s.w-s.P)/2,(s.w-s.P)/2);if(s.up)u.uC.value.y=s.up>0?clamp(Y-s.y+.04,.36,1.5):clamp(Y-s.y-.1,1.5,1.75);u.uT.value=calm?1.1:clk}}
  return any}
 function prep(){place();uDoll.value=st.doll&&!(blend&&blend.t<.5)?1:0;const r=roomAt(st.x,st.y,st.lv);if(r&&r!==st.room){st.room=r;hud()}
  for(const a of A){if(!a.p){a.q.value.k=0;continue}const l=R(a.p.room).level,d=hyp(st.x-a.p.x,st.y-a.p.y,st.h-a.p.h);a.q.value.k=st.walk||st.doll||l!==st.lv?0:1-clamp((d-.06)/.75,0,1)}
  if(st.doll)st.Y=null;const D=st.doll;skyM.visible=!D;skyM.position.set(0,0,0);groups.forEach((g,i)=>{g.visible=D?i<=st.lv:i===st.lv||stairs.some(o=>[o.level||0,(o.level||0)+1].includes(i));g.children.forEach(c=>{if(c.userData.line)c.visible=D})});signLive=signsAt()}
 let signLive=false;
 /* versão 2.0: acabamento de imagem (nitidez, brilho suave, cor de filme, vinheta e grão) */
 const PF=`precision highp float;varying vec2 vU;uniform sampler2D tD;uniform vec2 px;uniform float uS;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 T(vec2 u){return texture2D(tD,u).rgb;}
void main(){vec3 c=T(vU);vec3 bl=(T(vU+vec2(px.x,0.))+T(vU-vec2(px.x,0.))+T(vU+vec2(0.,px.y))+T(vU-vec2(0.,px.y)))*.25;c+=(c-bl)*.4*uS;
 vec3 g=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 d=vec2(cos(a),sin(a));g+=max(T(vU+d*px*9.)-.8,0.)+max(T(vU+d*px*22.)-.8,0.)*.7;}c+=g*.06;c-=max(c-.8,0.)*.5;
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c=c*c*(3.-2.*c)*.28+c*.72;
 c+=vec3(-.012,.004,.016)*(1.-smoothstep(.1,.5,l))+vec3(.018,.006,-.014)*smoothstep(.55,1.,l);
 vec2 q=vU-.5;c*=1.-.32*dot(q,q)*1.6;c+=(h(gl_FragCoord.xy)-.5)*.022;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
 let post=null;try{const W2=gl.capabilities.isWebGL2;const rt=new THREE.WebGLRenderTarget(4,4,{samples:W2?4:0,depthBuffer:true});const pm=new THREE.ShaderMaterial({vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:PF,uniforms:{tD:{value:rt.texture},px:{value:new THREE.Vector2(1,1)},uS:{value:1}},depthTest:false,depthWrite:false});const pq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),pm);pq.frustumCulled=false;const ps=new THREE.Scene();ps.add(pq);post={rt,pm,ps,pc:new THREE.OrthographicCamera(-1,1,1,-1,0,1)}}catch(e){post=null}
 const postSize=()=>{if(!post)return;const v=new THREE.Vector2();gl.getDrawingBufferSize(v);post.rt.setSize(v.x,v.y);post.pm.uniforms.px.value.set(1/v.x,1/v.y);post.pm.uniforms.uS.value=v.x>1400?1:.75};
 function draw(){prep();if(post&&opt.post!==false&&!window.__vtNoPost){gl.setRenderTarget(post.rt);gl.render(sc,cam);gl.setRenderTarget(null);gl.render(post.ps,post.pc)}else gl.render(sc,cam);labels();cone();moved=true}
 /* que parte do que se vê vem mesmo de fotografias (0 a 1), com mais peso ao centro */
 let moved=false,covT=null;const covB=new Uint8Array(32*32*4);function cover(){prep();covT=covT||new THREE.WebGLRenderTarget(32,32,{generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});const u=uCov.value;uCov.value=1;signG.visible=false;gl.setRenderTarget(covT);gl.render(sc,cam);gl.readRenderTargetPixels(covT,0,0,32,32,covB);gl.setRenderTarget(null);uCov.value=u;signG.visible=true;let t=0,w=0;for(let j=0;j<32;j++)for(let i=0;i<32;i++){const o=(j*32+i)*4;if(covB[o+1]<128)continue;const k=1.4-hyp(i-15.5,j-15.5)/22;t+=k*(covB[o]>115);w+=k}return w?t/w:1}
 /* ---- HUD ---- */
 const lay=T('div','vt-l'),top=T('div','vt-top'),nm=T('div','vt-name'),nb=T('b','',house.name||'Visita virtual'),ns=T('span'),bt=T('div','vt-btns'),bot=T('div','vt-bot'),strip=T('div','vt-strip'),map=T('div','vt-map');
 nm.append(nb,ns);const B=(t,f)=>{const b=T('button','',t);b.type='button';b.onclick=f;bt.append(b);return b};
 const bD=B('Casa em 3D',()=>doll(!st.doll)),bT=spots.length>1?B('Visita guiada',()=>tour?stop():guide()):null;
 if(el.requestFullscreen&&opt.full!==false)B('Ecrã inteiro',()=>document.fullscreenElement?document.exitFullscreen():el.requestFullscreen().catch(()=>{}));
 if(/^https:\/\//.test(house.link||'')){const a=T('a','',house.linkLabel||'Reservar');a.href=house.link;a.target='_blank';a.rel='noopener';bt.append(a)}
 const left=T('div','vt-left'),rec=T('button','vt-rec'),recP=T('p','vt-recp','Nenhuma fotografia mostra as zonas às riscas. Foram recriadas com os materiais da casa e podem ser diferentes na realidade.');rec.type='button';rec.hidden=recP.hidden=true;left.append(nm,rec,recP);
 let recOn=false,recT=0;const recShow=on=>{uCov.value=on?2:0;recP.hidden=!on;rec.setAttribute('aria-pressed',on);rec.textContent=on?'Esconder riscas':'Zona recriada';dirty=true};rec.onclick=()=>{recShow(uCov.value!==2);recSync()};recShow(false);
 const recSync=()=>{if(st.doll&&uCov.value===2)recShow(false);rec.hidden=st.doll||!(recOn||uCov.value===2)};
 function recCheck(dt){recT+=dt;if(recT<.35||!moved)return;recT=0;moved=false;if(!st.doll&&!blend){const c=cover();recOn=c<(recOn?G.REC[1]:G.REC[0])}recSync()}
 /* ajuda: o essencial aparece ao entrar e sai quando a pessoa já anda sozinha; o botão Ajuda mostra tudo */
 const touch=matchMedia('(pointer:coarse)').matches,help=T('div','vt-help');help.setAttribute('role','group');help.setAttribute('aria-label','Como andar pela casa');help.hidden=true;const ky=a=>'<span class="ks">'+a.map(k=>`<kbd data-k="${k}">${({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'})[k]||k}</kbd>`).join('')+'</span>',ic=d=>`<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`,MS='<rect x="11" y="7" width="10" height="17" rx="5"/><path d="M16 7v5"/>',FG='<path d="M13 18V8.5a2 2 0 0 1 4 0V15l5 1.2c1.300.3 2 1.400 1.800 2.700L23 25H14.500L10 19.500c-1-1.500 1-3 2.200-2z"/>',SP='<ellipse cx="16" cy="25" rx="9" ry="3.500"/>';
 const HELP=touch?[['look',ic(FG+'<path d="M5 8h4M5 8l2-2M5 8l2 2M27 8h-4M27 8l-2-2M27 8l-2 2"/>'),'Arraste o dedo para olhar à volta',1],['walk',ic('<g transform="translate(0 -4)">'+FG+'</g>'+SP),'Toque no chão para andar até lá',1],['zoom',ic('<path d="M11 21l-6 6M5 22v5h5M21 11l6-6M22 5h5v5"/>'),'Afaste dois dedos para aproximar']]
  :[['look',ic(MS+'<path d="M7 15H2M2 15l2-2M2 15l2 2M25 15h5M30 15l-2-2M30 15l-2 2"/>'),'Arraste com o rato para olhar à volta',1],['walk',ky(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']),'Ande e vire com as setas',1],['walk',ic('<path d="M13 4l10 9-5 .5 3 6-2.500 1.200-3-6L12 18z"/>'+SP),'Ou clique no chão para ir até lá',1],['side',ky(['W','A','S','D']),'W e S andam, A e D dão um passo para o lado'],['zoom',ic(MS+'<path d="M26 11V5M26 5l-2 2M26 5l2 2M26 20v6M26 26l-2-2M26 26l2-2"/>'),opt.page?'Ctrl e roda do rato para aproximar':'Roda do rato para aproximar']];
 let helpAll=false;const done=new Set();function helpDraw(){const rows=HELP.filter(h=>helpAll||h[3]&&!done.has(h[0]));help.replaceChildren(...rows.map(h=>{const d=T('div');d.innerHTML=h[1];d.append(T('span','',h[2]));return d}));help.classList.toggle('all',helpAll);const x=T('button','',helpAll?'Fechar':'Percebi');x.type='button';x.onclick=()=>{G.known=true;helpHide()};help.append(x)}
 const helpHide=()=>{help.hidden=true;helpAll=false;bH.setAttribute('aria-pressed',false)},helpStart=()=>{if(G.known||opt.manual||st.doll||tour)return;helpAll=false;helpDraw();help.hidden=false};
 const did=k=>{if(helpAll||opt.manual||done.has(k))return;done.add(k);if(done.has('look')&&done.has('walk'))G.known=true;if(!help.hidden)setTimeout(()=>{if(dead||help.hidden||helpAll)return;G.known?helpHide():helpDraw()},900)};
 const bH=B('Ajuda',()=>{if(helpAll)return helpHide();if(tour)stop();if(st.doll)doll(false);helpAll=true;helpDraw();help.hidden=false;bH.setAttribute('aria-pressed',true)});bH.setAttribute('aria-pressed',false);bH.classList.add('q');if(bt.querySelector('a'))bt.insertBefore(bH,bt.querySelector('a'));
 const tip=T('p','vt-tip',touch?'Toque no ecrã para andar à sua vontade':'Clique ou use as setas para andar à sua vontade');tip.hidden=true;let tipT=0;const tipShow=()=>{tip.hidden=false;clearTimeout(tipT);tipT=setTimeout(()=>tip.hidden=true,6000)};
 top.append(left,bt);bot.append(strip,map);el.append(lay,top,bot,help,tip);
 const NS='http://www.w3.org/2000/svg',X=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};let coneE=null,mapLv=-1;
 function drawMap(){map.replaceChildren();mapLv=st.lv;if(house.levels.length>1){const l=T('div','lv');house.levels.forEach((v,i)=>{const b=T('button','',v.name||'Piso '+i);b.type='button';b.setAttribute('aria-pressed',i===st.lv);b.onclick=()=>level(i);l.append(b)});map.append(l)}
  const rs=rooms.filter(r=>r.level===st.lv);if(!rs.length)return;const b=G.bbox(rs.flatMap(r=>r.pts)),s=Math.max(b[2]-b[0],b[3]-b[1]),g=X('svg',{viewBox:`${b[0]-s*.03} ${b[1]-s*.03} ${b[2]-b[0]+s*.06} ${b[3]-b[1]+s*.06}`,role:'img','aria-label':'Planta do piso'});
  for(const r of rs){const p=X('polygon',{points:r.pts.map(q=>q.join()).join(' '),'stroke-width':s*.012});p.dataset.r=r.id;const t=X('title',{});t.textContent=r.name;p.append(t);p.onclick=()=>{stop();goRoom(r)};g.append(p)}
  coneE=X('g',{});const a=.6,k=s*.2;coneE.append(X('path',{d:`M0 0L${k*Math.cos(a)} ${k*Math.sin(a)}A${k} ${k} 0 0 0 ${k*Math.cos(a)} ${-k*Math.sin(a)}Z`,fill:'#53dce9','fill-opacity':.55,stroke:'#060709','stroke-width':s*.006}),X('circle',{r:s*.028,fill:'#060709',stroke:'#53dce9','stroke-width':s*.018}));coneE.style.pointerEvents='none';g.append(coneE);map.append(g);if(opt.brand){const a=T('a','vt-by');a.href='https://nexora-labs.tech/pt/';a.target='_blank';a.rel='noopener';a.innerHTML=G.logo;a.setAttribute('aria-label','Visita virtual feita pela Nexora');map.append(a)}}
 const cone=()=>{if(coneE)coneE.setAttribute('transform',`translate(${st.x} ${st.y}) rotate(${st.yaw})`)};
 function climb(o,l){stop();const q=house.openings.filter(z=>z.type==='stairs'&&(z.level||0)===l).sort((a,b)=>hyp(a.x-o.x,a.y-o.y)-hyp(b.x-o.x,b.y-o.y))[0],r=q&&roomAt(q.x,q.y,l);if(!r)return level(l);const s=spots.filter(p=>p.room===r.id).sort((a,b)=>hyp(a.x-q.x,a.y-q.y)-hyp(b.x-q.x,b.y-q.y))[0];s?goSpot(s):goRoom(r)}
 function level(i){stop();if(st.doll){st.lv=i;const r=rooms.find(r=>r.level===i);if(r){const s=spots.find(p=>R(p.room).level===i),c=s?[s.x,s.y]:G.center(r.pts);st.x=c[0];st.y=c[1];st.room=r}hud();dirty=true;return}const s=spots.find(p=>R(p.room).level===i);if(s)return goSpot(s);const r=rooms.find(r=>r.level===i);if(r)goRoom(r)}
 let tags=[];const tag=(c,x,p,f,n)=>{const b=T('button',c,x);b.type='button';if(n)b.setAttribute('aria-label',n);b.onclick=f;lay.append(b);tags.push({b,p,c});return b};
 function hud(){if(mapLv!==st.lv||!map.firstChild)drawMap();const r=st.room;nm.classList.toggle('h',st.doll);ns.textContent=st.doll?'Toque numa divisão para entrar':r?r.name:'';bD.setAttribute('aria-pressed',st.doll);bD.textContent=st.doll?'Voltar a entrar':'Casa em 3D';if(st.doll||tour){if(!help.hidden)helpHide()}if(!tour)tip.hidden=true;recSync();if(bT){bT.setAttribute('aria-pressed',!!tour);bT.textContent=tour?'Parar':'Visita guiada'}
  map.querySelectorAll('polygon').forEach(p=>p.classList.toggle('on',!!r&&p.dataset.r===r.id));
  tags.forEach(t=>t.b.remove());tags=[];
  if(st.doll){for(const r of rooms)if(r.level===st.lv){const c=G.center(r.pts);tag('vt-room',r.name,new V3(c[0],LY[r.level]+.4,c[1]),()=>{doll(false);const s=spots.find(p=>p.room===r.id),q=s?[s.x,s.y]:c;st.x=q[0];st.y=q[1];st.room=r;if(s){slot(s);Object.assign(st,{yaw:s.yaw,pitch:s.mode==='360'?0:s.pitch,h:s.h,fov:fitFov(s),spot:s})}else{st.h=1.55;st.fov=roamFov();st.pitch=0}hud();dirty=true})}}
  else if(r&&!fly){for(const k of doors){const[a,b]=k.sides,n=a.r===r?b.r:b.r===r?a.r:null;if(n)tag('vt-door',n.name,new V3(k.o.x,LY[r.level]+1.2,k.o.y),()=>{stop();goRoom(n)},'Ir para '+n.name);if(n){const t=tags[tags.length-1];t.s=signs.find(s=>!s.up&&s.from===r&&s.to===n&&s.q[0]===k.o.x&&s.q[1]===k.o.y)}}
   for(const p of spots)if(p.room===r.id&&p!==st.spot){const b=tag('vt-spot','',new V3(p.x,LY[r.level]+.02,p.y),()=>{stop();goSpot(p)},'Ir para o ponto desta fotografia');b.append(E('i'))}
   for(const o of house.openings)if(o.type==='stairs'&&(o.level||0)===st.lv&&roomAt(o.x,o.y,st.lv)===r)for(const l of[st.lv+1,st.lv-1])if(house.levels[l]){tag('vt-door',(l>st.lv?'Subir: ':'Descer: ')+house.levels[l].name,new V3(o.x,LY[st.lv]+(l>st.lv?1.5:.8),o.y),()=>climb(o,l))}}
  const ph=r?photos.filter(p=>p.room===r.id):[];strip.hidden=st.doll||!ph.length;if(strip.dataset.r!==(r&&r.id)){strip.dataset.r=r?r.id:'';strip.replaceChildren(...ph.map((p,i)=>{const b=E('button');b.type='button';b.setAttribute('aria-label',`Fotografia ${i+1} de ${r.name}`);b.style.backgroundImage=`url("${p.thumb||p.src}")`;b.onclick=()=>{stop();G.isSpot(p)?goSpot(p):box(p)};b._p=p;return b}))}
  for(const b of strip.children)b.setAttribute('aria-current',b._p===(fly?fly.spot:st.spot));cone();opt.onRoom&&opt.onRoom(r)}
 const hudSoft=()=>{const r=roomAt(st.x,st.y,st.lv);if(r&&r!==st.room){st.room=r;hud()}};
 const _v=new V3();function labels(){const w=el.clientWidth,h=el.clientHeight,top=tags.length;for(const t of tags){_v.copy(t.p).project(cam);const on=_v.z<1&&Math.abs(_v.x)<1.02&&Math.abs(_v.y)<1&&!(t.c!=='vt-room'&&hyp(t.p.x-cam.position.x,t.p.z-cam.position.z)<.55);t.b.style.visibility=on?'visible':'hidden';if(t.s)t.b.style.opacity=t.s.a>.5?0:1;if(on)t.b.style.transform=`translate(${clamp((_v.x+1)/2*w,40,w-40)}px,${(1-_v.y)/2*h}px) translate(-50%,-50%)`}}
 function box(p){const b=T('div','vt-box'),i=E('img'),c=T('button','','Fechar');i.src=p.src;i.alt='Fotografia de '+(R(p.room)||{}).name;c.onclick=()=>b.remove();b.onclick=e=>e.target===b&&b.remove();b.append(i,c);el.append(b);c.focus()}
 let seq=[];function guide(again){if(!spots.length)return;closeEnd();if(st.doll)doll(false,true);if(!again||!seq.length)seq=film({T:0,enter:false,first:st.room}).stops;const s0={x:st.x,y:st.y,lv:st.lv,yaw:st.yaw,dwell:.1,step:0};if(!free(st.lv,st.x,st.y)){const q=stand(st.lv,st.x,st.y,st.room);s0.x=q[0];s0.y=q[1]}
  if(calm){let i=0;tour={};hud();const next=()=>{if(!tour||dead)return;if(i>=seq.length){stop();return end()}const s=seq[i++];goSpot(s.p,()=>{tour&&(tour.h=setTimeout(next,3500))})};return next()}
  tour={};fly={tour:1,t:0,from:{...st},pl:stroll([s0,...seq])};st.spot=null;hud();tipShow()}
 function stop(){if(tour){setTimeout(()=>{if(!dead&&!tour&&!endE)helpStart()},50);clearTimeout(tour.h);if(fly&&fly.tour)fly=null;if(st.Y!=null)st.h=st.Y-LY[st.lv];st.Y=null;st.roll=0;st.walk=0;tour=null;hud()}closeEnd()}
 /* filme: escolhe as paragens que cabem no tempo. Devolve o percurso pronto a amostrar */
 function film(o){const low=r=>/banho|wc|lavabo|entrada|hall|corredor|patamar|escada|arrum|despensa/i.test(r.name);const use=spots.filter(p=>!(o.off||[]).includes(p.id)&&!p.still);
  /* ordem de quem entra pela porta: divisão a divisão, a escada só quando o piso está visto */
  const ext=links.find(k=>k.sides.length===1&&k.o.type==='door'&&(k.o.level||0)===0),r0=o.first||ext&&ext.sides[0].r||use[0]&&R(use[0].room)||rooms[0],ord=[],seenR=new Set(),dfs=r=>{if(seenR.has(r))return;seenR.add(r);ord.push(r);doors.map(k=>k.sides[0].r===r?k.sides[1].r:k.sides[1].r===r?k.sides[0].r:null).filter(Boolean).sort((a,b)=>low(b)-low(a)).forEach(dfs)};dfs(r0);for(const s of[...stairs].sort((a,b)=>((b.level||0)===r0.level)-((a.level||0)===r0.level)))for(const l of[(s.level||0)+1,s.level||0]){const e=s.path[l===(s.level||0)?0:1],r=roomAt(e[0],e[1],l);r&&dfs(r)}rooms.forEach(dfs);
  const by=r=>use.filter(p=>p.room===r.id),full=ord.flatMap(r=>by(r).slice(0,low(r)?1:3));const mk=q=>{const s=stopsOf(q,{enter:o.enter!==false&&q.length&&q[0]===full[0]});return{stops:s,pl:s.length?stroll(s,{speed:o.speed}):null}};let b=mk(full);if(!o.T||!b.pl||b.pl.T<=o.T*1.06)return{...b,n:full.length};
  /* trechos seguidos da visita; ganha o que mostra mais divisões principais */
  const v1=full.filter((p,i)=>!low(R(p.room))||i===0),one=v1.filter((p,i)=>v1.findIndex(q=>q.room===p.room)===i);let best=null;for(const L of[v1,one])for(let i=0;i<L.length;i++)for(let j=L.length;j>i;j--){const q=L.slice(i,j),m=mk(q);if(!m.pl||m.pl.T>o.T*1.12)continue;const c=new Set(q.filter(p=>!low(R(p.room))).map(p=>p.room)).size*10+q.length+m.pl.T/o.T*4;if(!best||c>best.c)best={...m,c,n:q.length};break}return best||mk([one[0]||full[0]])}
 /* fotografias em falta: de cada sítio onde alguém se pode pôr, mede o que as fotografias não mostram e pede as que mais ajudam */
 function asks(max=2){const K=['x','y','h','yaw','pitch','fov','lv','room','spot','walk','Y','roll'],keep={};K.forEach(k=>keep[k]=st[k]);const asp=cam.aspect,sg=signG.visible;cam.aspect=4/3;const out=[];
  const see=(q,l,yaw,pitch)=>{Object.assign(st,{x:q[0],y:q[1],lv:l,h:1.5,yaw,pitch,fov:58,spot:null,walk:1,Y:null,roll:0});return cover()};
  for(const r of rooms){if(/patamar/i.test(r.name))continue;const P=[];for(const k of doors){const i=k.sides.findIndex(s=>s.r===r);if(i<0)continue;const s=k.sides[i],o=k.sides[1-i].r;P.push({q:stand(r.level,k.o.x-s.u[1]*.6,k.o.y+s.u[0]*.6,r),t:'Da passagem para '+o.name})}const c=G.center(r.pts);P.push({q:stand(r.level,c[0],c[1],r),t:'Do meio da divisão'});
   const b=G.bbox(r.pts);for(const[x,y]of[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]]){const q=stand(r.level,x+(c[0]-x)*.16,y+(c[1]-y)*.16,r);if(hyp(q[0]-x,q[1]-y)<1.5&&!P.some(p=>hyp(p.q[0]-q[0],p.q[1]-q[1])<.8))P.push({q,t:`Do canto ${y===b[1]?'de cima':'de baixo'}, à ${x===b[0]?'esquerda':'direita'}`})}
   const C=[];for(const p of P)for(let a=0;a<360;a+=30){const u=[Math.cos(a/57.2958),Math.sin(a/57.2958)];let d=99,w=0;r.pts.forEach((m,i)=>{const n=r.pts[(i+1)%r.pts.length],s=sub(n,m),k=u[0]*s[1]-u[1]*s[0];if(Math.abs(k)<1e-6)return;const z=sub(m,p.q),t=(z[0]*s[1]-z[1]*s[0])/k,v=(z[0]*u[1]-z[1]*u[0])/k;if(t>.01&&v>=0&&v<=1&&t<d){d=t;w=i}});if(d>90||d<1.2)continue;const cv=see(p.q,r.level,a,-6);C.push({p,a,d,w,h:[p.q[0]+u[0]*d,p.q[1]+u[1]*d],c:cv,s:(1-cv)*(.6+Math.min(d,4)*.25)})}
   let L=C.filter(c=>c.c<.45).sort((a,b)=>b.s-a.s),n=0;while(L.length&&n<max){const v=L[0],m=r.pts[v.w],e=sub(r.pts[(v.w+1)%r.pts.length],m),near=stairs.find(o=>((o.level||0)===r.level)&&hyp((o.path[0][0]+o.path[1][0])/2-v.h[0],(o.path[0][1]+o.path[1][1])/2-v.h[1])<1.1),dr=doors.find(k=>k.sides.some(s=>s.r===r)&&hyp(k.o.x-v.h[0],k.o.y-v.h[1])<.7),side=Math.abs(e[0])>Math.abs(e[1])?(e[0]>0?'de cima':'de baixo'):(e[1]>0?'da direita':'da esquerda');
    out.push({room:r.name,level:r.level,x:v.p.q[0],y:v.p.q[1],yaw:v.a,from:v.p.t,to:near?'para a escada':dr?'para a passagem de '+dr.sides.find(s=>s.r!==r).r.name:'para a parede '+side+' da planta',c:v.c});n++;L=L.filter(o=>hyp(o.h[0]-v.h[0],o.h[1]-v.h[1])>1.6&&Math.abs(ang(o.a,v.a))>50)}}
  for(const o of stairs){const l=o.level||0,[p,q]=o.path,a=Math.atan2(q[1]-p[1],q[0]-p[0])*57.2958,L=hyp(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],b=[p[0]-u[0]*.5,p[1]-u[1]*.5],r=roomAt(b[0],b[1],l)||roomAt(p[0],p[1],l);if(r&&see(b,l,a,18)<.45)out.push({room:r.name,level:l,x:b[0],y:b[1],yaw:a,from:'Do fundo da escada',to:'a olhar para cima',c:0})}
  Object.assign(st,keep);cam.aspect=asp;signG.visible=sg;dirty=true;return out.sort((a,b)=>a.level-b.level)}
 /* ecrã final, como nos Reels */
 let endE=null;const closeEnd=()=>{if(endE){endE.remove();endE=null;el.classList.remove('ended')}};
 function end(){closeEnd();endE=T('div','vt-end');const b=(t,c,f)=>{const x=T('button',c,t);x.type='button';x.onclick=f;return x},row=T('div');const rp=b('Ver outra vez','rp',()=>guide(true));rp.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 3.5v5h5"/></svg>');
  row.append(rp,b('Explorar a casa','',()=>{closeEnd();helpStart();cv.focus({preventScroll:true})}));if(/^https:\/\//.test(house.link||'')){const a=T('a','',house.linkLabel||'Reservar');a.href=house.link;a.target='_blank';a.rel='noopener';row.append(a)}endE.append(T('p','',house.name||'Visita virtual'),row);el.append(endE);el.classList.add('ended');rp.focus({preventScroll:true})}
 /* ---- entrada ---- */
 const keys=new Set(),KM={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',w:'f',s:'b',a:'sl',d:'sr',W:'f',S:'b',A:'sl',D:'sr'};
 const lit=(k,on)=>{const q=k.length===1?k.toUpperCase():k;help.querySelectorAll('kbd').forEach(b=>b.dataset.k===q&&b.classList.toggle('on',on))};
 const kd=e=>{if(dead||!el.clientWidth||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target,own=el.contains(t);if(!own&&t!==document.body&&t!==document.documentElement||/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)||document.querySelector('dialog[open]'))return;if(e.key==='Escape'&&!help.hidden){G.known=true;return helpHide()}if(inPage()){const b=el.getBoundingClientRect();if(b.top<-b.height*.35||b.bottom>innerHeight+b.height*.5)return}if(!KM[e.key]||endE||st.doll||el.querySelector('.vt-box'))return;e.preventDefault();stop();if(fly){fly=null;st.h=1.55;st.Y=null;st.roll=0;st.walk=0;hud()}keys.add(KM[e.key]);lit(e.key,true);did('walk')};
 const ku=e=>{if(!KM[e.key])return;keys.delete(KM[e.key]);lit(e.key,false);if(!keys.size&&!dead)hud()},kb=()=>{keys.clear();help.querySelectorAll('.on').forEach(b=>b.classList.remove('on'))};if(!opt.manual){addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',kb)}
 const ps=new Map();let mv=0,pin=0;const ray=new THREE.Raycaster();
 cv.onpointerdown=e=>{cv.focus({preventScroll:true});try{cv.setPointerCapture(e.pointerId)}catch(_){}ps.set(e.pointerId,[e.clientX,e.clientY]);if(ps.size===1)mv=0;pin=0;if(tour)stop()};
 cv.onpointermove=e=>{const p=ps.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;mv+=Math.abs(dx)+Math.abs(dy);
  if(ps.size===2){const[a,b]=[...ps.values()],d=hyp(a[0]-b[0],a[1]-b[1]);if(pin)zoom(pin/d);pin=d;return}
  if(!fly&&!st.doll&&st.walk){st.walk=0;st.Y=null;st.roll=0;st.h=1.55}if(st.doll){orb.a+=dx*.006;orb.e=clamp(orb.e+dy*.005,.2,1.5)}else{const k=st.fov/el.clientHeight;if(fly){if(mv>6){fly=null;hud()}else return}st.yaw-=dx*k;st.pitch=clamp(st.pitch+dy*k,-70,70);if(mv>60)did('look')}dirty=true};
 cv.onpointerup=cv.onpointercancel=e=>{ps.delete(e.pointerId);pin=0;if(e.type==='pointerup'&&mv<7&&!ps.size)click(e)};
 /* dentro de uma página comprida, a roda e as setas continuam a servir para a percorrer */
 const inPage=()=>opt.page&&!document.fullscreenElement;
 const zoom=k=>{if(st.doll)orb.d=clamp(orb.d*k,4,60);else st.fov=clamp(st.fov*k,22,95);dirty=true};cv.addEventListener('wheel',e=>{if(inPage()&&!e.ctrlKey)return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-80,80)*.0016))},{passive:false});
 function click(e){const b=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);const h=ray.intersectObjects(meshes.filter(m=>m.parent.visible))[0];if(!h)return;const r=h.object.userData.r;
  if(st.doll){const t=tags.find(t=>t.b.textContent===r.name);t&&t.b.click();return}
  if(h.object.userData.k==='floor'){let x=h.point.x,y=h.point.z;const c=G.center(r.pts);for(let i=0;i<20&&!r.pts.every((p,j)=>G.seg([x,y],p,r.pts[(j+1)%r.pts.length]).d>.3);i++){x+=(c[0]-x)*.12;y+=(c[1]-y)*.12}did('walk');go({x,y,yaw:st.yaw})}else if(r!==st.room)goRoom(r)}
 const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;gl.setSize(w,h,false);postSize();cam.aspect=w/h;if(st.spot)st.fov=fitFov(st.spot);dirty=true};const ro=new ResizeObserver(size);ro.observe(el);
 /* ---- arranque ---- */
 const wait=T('div','vt-wait'),wt=T('div','','A preparar a visita'),wi=E('i'),wb=E('b');wi.append(wb);wait.innerHTML=G.logo;wait.append(wt,wi);el.append(wait);
 const load=p=>new Promise(ok=>{const im=new Image();im.onload=()=>{try{const pano=p.mode==='360',W=Math.min(pano?2048:opt.hi?1800:1100,im.naturalWidth),H=Math.round(W*im.naturalHeight/im.naturalWidth),c=E('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0,W,H);p._big=x.getImageData(0,0,W,H);for(const q of p.mask||[])x.clearRect(q[0]*W,q[1]*H,(q[2]-q[0])*W,(q[3]-q[1])*H);p._t=tex(c,pano);const s=E('canvas');s.width=p._W=180;s.height=p._H=Math.round(180*H/W);const g=s.getContext('2d');g.drawImage(im,0,0,180,p._H);p._px=g.getImageData(0,0,180,p._H).data}catch(e){console.warn(e)}ok()};im.onerror=()=>ok();im.src=p.src});
 let last=0;const loop=t=>{if(dead)return;requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;step(dt)};
 const ready=(async()=>{let n=0;await Promise.all((house.textures||[]).map(loadTx));for(let i=0;i<spots.length;i+=3){await Promise.all(spots.slice(i,i+3).map(load));n+=3;wb.style.width=Math.min(100,n/spots.length*100)+'%';if(dead)return}
  size();await Promise.race([Promise.all(['500 80px Poppins'].map(f=>document.fonts.load(f))).catch(()=>0),new Promise(r=>setTimeout(r,1500))]);build();buildSigns();const f=(opt.start&&spots.find(p=>p.id===opt.start))||spots[0];if(f){const r=R(f.room);slot(f);Object.assign(st,{x:f.x,y:f.y,h:f.h,yaw:f.yaw,pitch:f.mode==='360'?0:f.pitch,lv:r.level,room:r,spot:f,fov:fitFov(f)})}else if(rooms[0]){const r=rooms[0],c=G.center(r.pts);Object.assign(st,{x:c[0],y:c[1],lv:r.level,room:r,fov:roamFov()})}
  if(opt.doll)st.doll=true;wait.remove();hud();helpStart();if(opt.manual)draw();else requestAnimationFrame(loop)})();
 return{ready,film,cover,asks,signs,clock:t=>clk=t,pose,stroll,trail,free,grid,end,roomAt,st,orb,step,draw(){dirty=true;step(0)},goSpot,goRoom,doll,guide,stop,rooms,spots,canvas:cv,resize:size,destroy(){dead=true;removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',kb);clearTimeout(tipT);covT&&covT.dispose();stop();ro.disconnect();sc.traverse(o=>{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose&&o.material.dispose()});spots.forEach(p=>p._t&&p._t.dispose());A.forEach(a=>a.full&&a.full.dispose());gl.dispose();gl.forceContextLoss&&gl.forceContextLoss();root.replaceChildren()}}
};
return G}
