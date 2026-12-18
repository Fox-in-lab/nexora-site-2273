import { useEffect, useRef, useState } from "react";

/* A Nora feita de partículas: começa como uma nuvem, junta-se num retrato quando entra no ecrã,
   afasta-se do rato e volta a dispersar quando sai. */
export function NoraParticles({ caption }: { caption: string }) {
  const host = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      const img = new Image();
      img.src = "/nora/nora-natural.jpg";
      await img.decode().catch(() => {});
      if (dead || !host.current || !img.naturalWidth) return;
      const el = host.current;
      const small = innerWidth < 760, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      /* amostra do retrato: mais pontos onde há mais luz */
      const W = small ? 150 : 210, H = Math.round(W * 4 / 3);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const cx = cv.getContext("2d")!; cx.drawImage(img, 0, 0, W, H);
      const px = cx.getImageData(0, 0, W, H).data;
      const tgt: number[] = [], col: number[] = [], rnd: number[] = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4, r = px[o] / 255, g = px[o + 1] / 255, b = px[o + 2] / 255;
        const l = 0.3 * r + 0.55 * g + 0.15 * b;
        if (l < 0.07 || Math.random() > Math.pow(l, 0.9) * 1.25) continue;
        const X = (x / W - 0.5) * 3, Y = (0.5 - y / H) * 4, Z = (l - 0.4) * 0.6;
        tgt.push(X + (Math.random() - 0.5) * 0.012, Y + (Math.random() - 0.5) * 0.012, Z);
        col.push(Math.min(1, r * 1.1), Math.min(1, g * 1.08), Math.min(1, b * 1.15));
        rnd.push(Math.random());
      }
      const n = rnd.length, start = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, R = 2.2 + Math.random() * 3.5, s = Math.sqrt(1 - u * u);
        start[i * 3] = Math.cos(a) * s * R; start[i * 3 + 1] = u * R; start[i * 3 + 2] = Math.sin(a) * s * R - 1;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(tgt, 3));
      geo.setAttribute("start", new THREE.BufferAttribute(start, 3));
      geo.setAttribute("col", new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute("rnd", new THREE.Float32BufferAttribute(rnd, 1));
      const gl = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      gl.setClearColor(0x000000, 0);
      el.append(gl.domElement);
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 3 / 4, 0.1, 50);
      cam.position.set(0, 0, 2 / Math.tan((35 / 2) * Math.PI / 180));
      const U = { uR: { value: 0 }, uT: { value: 0 }, uP: { value: 0 }, uM: { value: new THREE.Vector3(9, 9, 0) }, uS: { value: gl.getPixelRatio() * (small ? 1.25 : 1) } };
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U,
        vertexShader: `attribute vec3 start;attribute vec3 col;attribute float rnd;uniform float uT;uniform float uP;uniform float uR;uniform vec3 uM;uniform float uS;varying vec3 vC;varying float vA;
          void main(){float k=clamp((uP*1.35-rnd*.35),0.,1.);k=k*k*(3.-2.*k);
            vec3 sw=vec3(sin(uT*.6+rnd*40.),cos(uT*.5+rnd*30.),sin(uT*.4+rnd*20.))*.025;
            vec3 p=mix(start+vec3(sin(uT*.2+rnd*9.),cos(uT*.17+rnd*7.),0.)*.4,position+sw,k);
            vec2 d=p.xy-uM.xy;float r=length(d);p.xy+=normalize(d+1e-4)*smoothstep(.55,0.,r)*.35*k;p.z+=smoothstep(.55,0.,r)*.4*k;
            vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
            gl_PointSize=(1.4+rnd*1.6)*uS*(7./-mv.z);
            float tw=.75+.25*sin(uT*2.+rnd*60.);vC=mix(vec3(.33,.86,.91),col,k*.85+.15);float lum=dot(col,vec3(.33));vA=(.25+.75*k)*tw*mix(1.,(.12+.5*smoothstep(.45,.9,lum))*(.6+.4*sin(uT*1.3+rnd*90.)),uR);}`,
        fragmentShader: `precision highp float;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=clamp(vA*smoothstep(.5,0.,d)*1.4,0.,1.);gl_FragColor=vec4(vC*a,a);}`,
      });
      const pts = new THREE.Points(geo, mat);
      sc.add(pts);
      const size = () => { const w = el.clientWidth, h = el.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();
      let inView = false, goal = 0, mx = 0, my = 0, raf = 0, t0 = performance.now(), typed = 0;
      const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting && e.intersectionRatio > 0.25; goal = inView ? 1 : 0; }, { threshold: [0, 0.25, 0.5] });
      io.observe(el);
      const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
      const move = (e: PointerEvent) => {
        const b = el.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), cam);
        if (ray.ray.intersectPlane(plane, hit)) U.uM.value.copy(hit);
        mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5;
      };
      const leave = () => U.uM.value.set(9, 9, 0);
      el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (document.hidden) return;
        const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
        U.uT.value += calm ? 0 : dt;
        const p = U.uP.value;
        U.uP.value = calm ? goal : p + (goal - p) * (goal > p ? 0.018 : 0.03);
        const free = 1 - U.uR.value;
        pts.rotation.y += ((mx * 0.35 * free) - pts.rotation.y) * 0.05;
        pts.rotation.x += ((my * 0.2 * free) - pts.rotation.x) * 0.05;
        U.uR.value += ((U.uP.value > 0.93 ? 1 : 0) - U.uR.value) * 0.02;
        if (photo.current) photo.current.style.opacity = String(U.uR.value);
        if (U.uP.value > 0.8 && typed < caption.length) { typed += dt * 22; setSaid(caption.slice(0, Math.floor(typed))); }
        if (U.uP.value < 0.2 && typed > 0) { typed = 0; setSaid(""); }
        if (inView || U.uP.value > 0.002) gl.render(sc, cam);
        el.style.setProperty("--reveal", String(U.uR.value));
      };
      raf = requestAnimationFrame(frame);
      stop = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); gl.dispose(); geo.dispose(); mat.dispose(); gl.domElement.remove(); };
    })();
    return () => { dead = true; stop(); };
  }, [caption]);
  return (
    <div className="nora-particles" ref={host} role="img" aria-label="Nora, Nexora’s AI character, drawn in points of light">
      <img ref={photo} className="nora-photo" src="/nora/nora-natural.jpg" alt="" aria-hidden="true" />
      <span className="nora-glow" aria-hidden="true" />
      <p className="nora-sub" aria-hidden="true">{said}<span>{said ? "▍" : ""}</span></p>
    </div>
  );
}
