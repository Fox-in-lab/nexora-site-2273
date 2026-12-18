import { useEffect, useRef, useState } from "react";

type Shot = { src: string; label: string };

/* Fotografias que começam como desenho técnico (linhas tipo CAD sobre grelha), passam a imagem real
   e voltam ao traço, sempre com uma câmara lenta, como vistas de um drone. */
export function BlueprintPhotos({ shots, aspect = 1.5, hold = 3.4 }: { shots: Shot[]; aspect?: number; hold?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState({ label: shots[0]?.label ?? "", scan: 0, mode: "SCAN" });
  useEffect(() => {
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      const loader = new THREE.TextureLoader();
      const tex = await Promise.all(shots.map((s) => new Promise<THREE.Texture | null>((ok) => loader.load(s.src, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; ok(t); }, undefined, () => ok(null)))));
      if (dead || !host.current) return;
      const el = host.current;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const gl = new THREE.WebGLRenderer({ antialias: true, alpha: false });
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      gl.outputColorSpace = THREE.SRGBColorSpace;
      el.prepend(gl.domElement);
      const sc = new THREE.Scene(); sc.background = new THREE.Color("#05080a");
      const cam = new THREE.PerspectiveCamera(32, aspect, 0.1, 50);
      const U = {
        uA: { value: tex[0] }, uP: { value: 0 }, uR: { value: 0 }, uT: { value: 0 },
        uPx: { value: new THREE.Vector2(1 / 1080, 1 / 720) },
      };
      const mat = new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `precision highp float;varying vec2 vU;uniform sampler2D uA;uniform float uP;uniform float uR;uniform float uT;uniform vec2 uPx;
          float L(vec2 u){vec3 c=texture2D(uA,u).rgb;return dot(c,vec3(.3,.59,.11));}
          float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
          float edge(vec2 u,float r){vec2 d=uPx*r;
            float tl=L(u+vec2(-d.x,d.y)),t=L(u+vec2(0.,d.y)),tr=L(u+d),l=L(u-vec2(d.x,0.)),rr=L(u+vec2(d.x,0.)),bl=L(u-d),b=L(u-vec2(0.,d.y)),br=L(u+vec2(d.x,-d.y));
            float gx=-tl-2.*l-bl+tr+2.*rr+br,gy=-tl-2.*t-tr+bl+2.*b+br;return length(vec2(gx,gy));}
          void main(){vec2 u=vU;
            /* grelha de desenho técnico */
            vec2 g=fract(u*vec2(24.,16.));float minor=max(step(g.x,.025),step(g.y,.035));vec2 G=fract(u*vec2(6.,4.));float major=max(step(G.x,.006),step(G.y,.009));
            vec3 base=vec3(.02,.035,.045)+vec3(.33,.86,.91)*(minor*.035+major*.08);
            /* traço: arestas fortes e finas */
            float e=smoothstep(.5,.95,edge(u,1.15))*.8+smoothstep(.85,1.4,edge(u,3.))*.3;
            /* o desenho faz-se numa varredura diagonal com algum ruído */
            float ord=u.x*.65+(1.-u.y)*.35+(h(floor(u*vec2(90.,60.)))-.5)*.06;float s=smoothstep(ord-.02,ord+.02,uP*1.12-.04);
            float o2=u.x*.65+(1.-u.y)*.35;float front=exp(-abs(o2-(uP*1.12-.04))*90.)*step(uP,.995);
            vec3 line=vec3(.33,.86,.91)*e*s*(.85+.08*sin(uT*3.+u.y*80.));
            vec3 photo=texture2D(uA,u).rgb;photo=mix(vec3(dot(photo,vec3(.33))),photo,.96)*.97;
            vec3 c=mix(base+line+vec3(.74,.94,.41)*front*.35,photo,uR)+line*.18*uR;
            float v=length(u-.5);c*=1.-.35*smoothstep(.45,.8,v);c+=(h(gl_FragCoord.xy+uT)-.5)*.02;
            gl_FragColor=vec4(c,1.);}`,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * aspect, 2), mat);
      plane.scale.setScalar(1.32);
      sc.add(plane);
      const size = () => { const w = el.clientWidth, h = el.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();
      let inView = false;
      const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.15 }); io.observe(el);
      /* trajetória de drone: cada fotografia tem um movimento lento diferente */
      const paths = shots.map((_, i) => {
        const r = (k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5;
        return { from: new THREE.Vector3((r(1) - 0.5) * 0.5, (r(2) - 0.5) * 0.3, 3.75), to: new THREE.Vector3((r(3) - 0.5) * 0.5, (r(4) - 0.5) * 0.3, 3.35), yaw: (r(5) - 0.5) * 0.12, tilt: 0.06 + r(6) * 0.08 };
      });
      let idx = 0, phase = 0, timer = 0, life = 0, raf = 0, last = performance.now(), hudT = 0;
      const total = 2.2 + 0.8 + hold + 0.6 + 1.2;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (document.hidden || !inView) return;
        U.uT.value += dt; timer += dt; life += dt;
        if (calm) { U.uP.value = 1; U.uR.value = 1; }
        else if (phase === 0) { U.uP.value = Math.min(1, timer / 2.2); if (U.uP.value >= 1) { phase = 1; timer = 0; } }
        else if (phase === 1) { U.uR.value = Math.min(1, timer / 0.8); if (timer > 0.8 + hold) { phase = 2; timer = 0; } }
        else if (phase === 2) { U.uR.value = Math.max(0, 1 - timer / 0.6); if (timer > 0.6) { phase = 3; timer = 0; } }
        else if (phase === 3) { U.uP.value = Math.max(0, 1 - timer / 1.2); if (timer > 1.2) { idx = (idx + 1) % shots.length; if (tex[idx]) U.uA.value = tex[idx]; phase = 0; timer = 0; life = 0; } }
        const p = paths[idx], k = calm ? 0.5 : Math.min(1, life / total), e = k * k * (3 - 2 * k);
        cam.position.lerpVectors(p.from, p.to, e);
        cam.rotation.set(0, 0, 0);
        plane.rotation.set(-p.tilt * (1 - e * 0.5), p.yaw * (e - 0.5), 0);
        gl.render(sc, cam);
        hudT += dt;
        if (hudT > 0.12) { hudT = 0; setHud({ label: shots[idx].label, scan: Math.round(U.uP.value * 100), mode: U.uR.value > 0.5 ? "LIVE" : U.uP.value < 1 ? "SCAN" : "MODEL" }); }
      };
      raf = requestAnimationFrame(frame);
      stop = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); gl.dispose(); mat.dispose(); tex.forEach((t) => t?.dispose()); gl.domElement.remove(); };
    })();
    return () => { dead = true; stop(); };
  }, [shots, aspect, hold]);
  return (
    <div className="bp" ref={host} style={{ aspectRatio: String(aspect) }} role="img" aria-label={`Fox Village: ${hud.label}`}>
      <div className="bp-hud" aria-hidden="true">
        <span className="bp-c tl" /><span className="bp-c tr" /><span className="bp-c bl" /><span className="bp-c br" />
        <span className="bp-top">URGUEIRA · SERRA DO CARAMULO · ALT 700 M</span>
        <span className="bp-mode"><i />{hud.mode} {hud.mode === "SCAN" ? `${hud.scan}%` : ""}</span>
        <span className="bp-label">{hud.label}</span>
        <span className="bp-cross" />
      </div>
    </div>
  );
}
