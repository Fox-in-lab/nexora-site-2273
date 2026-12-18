import { useEffect, useRef, useState } from "react";

type Shot = { src: string; label: string };

/* Fotografias que se formam a partir de pontos de luz, ficam reais por uns segundos
   e voltam a desfazer-se para dar lugar à seguinte. */
export function ImageParticles({ shots, aspect = 1.5, hold = 3.2 }: { shots: Shot[]; aspect?: number; hold?: number }) {
  const host = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [label, setLabel] = useState("");
  useEffect(() => {
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      const imgs = await Promise.all(shots.map((s) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s.src; })));
      if (dead || !host.current) return;
      const el = host.current;
      const small = innerWidth < 760, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const GW = small ? 120 : 180, GH = Math.round(GW / aspect), n = GW * GH;
      const Wd = 2 * aspect, Hd = 2; // plano 3:2 com 2 de altura
      /* cores de cada fotografia na mesma grelha */
      const cols = imgs.map((im) => {
        const c = document.createElement("canvas"); c.width = GW; c.height = GH;
        const x = c.getContext("2d")!; if (im) x.drawImage(im, 0, 0, GW, GH);
        const d = x.getImageData(0, 0, GW, GH).data, out = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { out[i * 3] = d[i * 4] / 255; out[i * 3 + 1] = d[i * 4 + 1] / 255; out[i * 3 + 2] = d[i * 4 + 2] / 255; }
        return out;
      });
      const tgt = new Float32Array(n * 3), start = new Float32Array(n * 3), rnd = new Float32Array(n);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
        const i = y * GW + x;
        tgt[i * 3] = ((x + 0.5) / GW - 0.5) * Wd; tgt[i * 3 + 1] = (0.5 - (y + 0.5) / GH) * Hd; tgt[i * 3 + 2] = 0;
        const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 2.6;
        start[i * 3] = Math.cos(a) * r * 1.4; start[i * 3 + 1] = Math.sin(a) * r * 0.8; start[i * 3 + 2] = (Math.random() - 0.5) * 3 - 0.5;
        rnd[i] = Math.random();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(tgt, 3));
      geo.setAttribute("start", new THREE.BufferAttribute(start, 3));
      geo.setAttribute("rnd", new THREE.BufferAttribute(rnd, 1));
      const colAttr = new THREE.BufferAttribute(new Float32Array(cols[0]), 3);
      geo.setAttribute("col", colAttr);
      const gl = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setClearColor(0, 0);
      el.append(gl.domElement);
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, aspect, 0.1, 50);
      cam.position.set(0, 0, 1 / Math.tan((30 / 2) * Math.PI / 180));
      const U = { uT: { value: 0 }, uP: { value: 0 }, uR: { value: 0 }, uM: { value: new THREE.Vector3(9, 9, 0) }, uS: { value: gl.getPixelRatio() * (small ? 1.6 : 1.25) } };
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
        vertexShader: `attribute vec3 start;attribute vec3 col;attribute float rnd;uniform float uT;uniform float uP;uniform float uR;uniform vec3 uM;uniform float uS;varying vec3 vC;varying float vA;
          void main(){float k=clamp(uP*1.4-rnd*.4,0.,1.);k=k*k*(3.-2.*k);float l=dot(col,vec3(.3,.55,.15));
            vec3 p=mix(start+vec3(sin(uT*.3+rnd*9.),cos(uT*.25+rnd*7.),0.)*.25,position+vec3(0.,0.,(l-.5)*.25*(1.-uR)),k);
            vec2 d=p.xy-uM.xy;float r=length(d);p.xy+=normalize(d+1e-4)*smoothstep(.35,0.,r)*.18*k;p.z+=smoothstep(.35,0.,r)*.25*k;
            vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.6+rnd*1.4)*uS*(3.7/-mv.z);
            vC=mix(vec3(.33,.86,.91)*(.6+l),col,.25+.75*k);vA=(.3+.7*k)*(.8+.2*sin(uT*2.+rnd*60.))*mix(1.,.18*smoothstep(.55,.95,l),uR);}`,
        fragmentShader: `precision highp float;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=clamp(vA*smoothstep(.5,.05,d)*1.3,0.,1.);gl_FragColor=vec4(vC*a,a);}`,
      });
      const pts = new THREE.Points(geo, mat); sc.add(pts);
      const size = () => { const w = el.clientWidth, h = el.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();
      let inView = false;
      const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting && e.intersectionRatio > 0.3; }, { threshold: [0, 0.3, 0.6] }); io.observe(el);
      const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
      const move = (e: PointerEvent) => { const b = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam); if (ray.ray.intersectPlane(plane, hit)) U.uM.value.copy(hit); };
      const leave = () => U.uM.value.set(9, 9, 0);
      el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
      /* ciclo: juntar → fotografia → desfazer → seguinte */
      let idx = 0, phase = 0, timer = 0, raf = 0, last = performance.now();
      const show = (i: number) => { colAttr.copyArray(cols[i]); colAttr.needsUpdate = true; if (photo.current) photo.current.src = shots[i].src; setLabel(shots[i].label); };
      show(0);
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (document.hidden) return;
        U.uT.value += calm ? 0 : dt;
        if (!inView && phase === 0 && U.uP.value < 0.01) return;
        timer += dt;
        if (calm) { U.uP.value = 1; U.uR.value = 1; }
        else if (phase === 0) { U.uP.value = Math.min(1, U.uP.value + dt / 1.8); U.uR.value = Math.max(0, U.uR.value - dt); if (U.uP.value >= 1) { phase = 1; timer = 0; } }
        else if (phase === 1) { U.uR.value = Math.min(1, U.uR.value + dt / 0.9); if (timer > hold) { phase = 2; timer = 0; } }
        else if (phase === 2) { U.uR.value = Math.max(0, U.uR.value - dt / 0.6); if (U.uR.value <= 0) { U.uP.value = Math.max(0, U.uP.value - dt / 1.1); if (U.uP.value <= 0) { idx = (idx + 1) % shots.length; show(idx); phase = inView ? 0 : 3; } } }
        else if (phase === 3 && inView) phase = 0;
        if (photo.current) photo.current.style.opacity = String(U.uR.value);
        el.style.setProperty("--reveal", String(U.uR.value));
        gl.render(sc, cam);
      };
      raf = requestAnimationFrame(frame);
      stop = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); gl.dispose(); geo.dispose(); mat.dispose(); gl.domElement.remove(); };
    })();
    return () => { dead = true; stop(); };
  }, [shots, aspect, hold]);
  return (
    <div className="img-particles" ref={host} style={{ aspectRatio: String(aspect) }}>
      <img ref={photo} className="img-particles-photo" alt="" aria-hidden="true" />
      <span className="nora-glow" aria-hidden="true" />
      <p className="img-particles-label" aria-live="polite">{label}</p>
    </div>
  );
}
