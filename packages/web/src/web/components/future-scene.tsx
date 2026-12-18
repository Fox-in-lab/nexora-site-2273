import { useEffect, useRef } from "react";

/* Ensaio «design de futuro»: o X da Nexora feito de dois feixes de luz (lima e ciano),
   rochas a flutuar à volta, poeira no ar, câmara que segue o rato e mergulha com o scroll. */
export function FutureScene({ soft = false }: { soft?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dead = false, stop = () => {};
    (async () => {
      const THREE = await import("three");
      if (dead || !host.current) return;
      const el = host.current;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const small = innerWidth < 760;
      const gl = new THREE.WebGLRenderer({ antialias: !small, alpha: false, powerPreference: "high-performance" });
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
      gl.outputColorSpace = THREE.SRGBColorSpace;
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.1;
      el.append(gl.domElement);
      const sc = new THREE.Scene();
      sc.background = new THREE.Color("#060709");
      sc.fog = new THREE.FogExp2("#060709", 0.045);
      const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
      const LIME = new THREE.Color("#bdf069"), CYAN = new THREE.Color("#53dce9");

      /* feixes: núcleo fino + halo largo, em mistura aditiva */
      const beamMat = (c: THREE.Color, w: number, k: number) =>
        new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          uniforms: { uC: { value: c }, uT: { value: 0 }, uK: { value: k }, uW: { value: w } },
          vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          fragmentShader: `precision highp float;varying vec2 vU;uniform vec3 uC;uniform float uT;uniform float uK;uniform float uW;
            void main(){float d=abs(vU.y-.5)*2.;float core=exp(-d*d*uW);float along=smoothstep(0.,.38,vU.x)*smoothstep(1.,.62,vU.x);
            float pulse=.85+.15*sin(uT*3.+vU.x*40.)+.25*smoothstep(.97,1.,sin(vU.x*9.-uT*2.2));
            vec3 col=mix(uC,vec3(1.),core*core*.75);gl_FragColor=vec4(col*core*along*pulse*uK,1.);}`,
        });
      const beams = new THREE.Group();
      sc.add(beams);
      const mats: THREE.ShaderMaterial[] = [];
      for (const [c, a] of [[LIME, Math.PI / 4], [CYAN, -Math.PI / 4]] as const) {
        for (const [h, w, k] of [[0.04, 6, 1.7], [0.5, 9, 0.32], [2, 14, 0.07]]) {
          const m = beamMat(c, w, soft ? k * 0.6 : k);
          mats.push(m);
          const p = new THREE.Mesh(new THREE.PlaneGeometry(26, h), m);
          p.rotation.z = a;
          beams.add(p);
        }
      }
      /* clarão no cruzamento */
      const flareMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
        vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `precision highp float;varying vec2 vU;uniform float uT;void main(){vec2 p=vU-.5;float r=length(p);
          float g=exp(-r*16.)*1.1+exp(-r*6.)*.18;float s=exp(-abs(p.y)*90.)*exp(-abs(p.x)*4.)*.6;
          vec3 c=mix(vec3(.74,.94,.41),vec3(.33,.86,.91),.5+.5*sin(uT*.7));gl_FragColor=vec4((vec3(1.)*g*.6+c*g+c*s)*(.9+.1*sin(uT*5.)),1.);}`,
      });
      const flare = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), flareMat);
      sc.add(flare);

      /* rochas com relevo irregular */
      const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
      const rockGeo = (seed: number) => {
        const g = new THREE.IcosahedronGeometry(1, small ? 4 : 5);
        const p = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i);
          const n = v.clone().normalize();
          let d = 0, f = 1.3, a = 0.32;
          for (let o = 0; o < 4; o++) {
            const q = n.clone().multiplyScalar(f).addScalar(seed);
            d += (hash(Math.floor(q.x * 3), Math.floor(q.y * 3), Math.floor(q.z * 3)) - 0.5) * a * 0.6 + Math.sin(q.x * 2.1 + q.y * 1.7 + seed) * Math.cos(q.z * 2.3 - seed) * a * 0.5;
            f *= 2.1; a *= 0.5;
          }
          v.copy(n.multiplyScalar(1 + d)).multiply(new THREE.Vector3(1, 0.78 + (seed % 0.3), 0.9));
          p.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals();
        return g;
      };
      const rockMat = new THREE.MeshStandardMaterial({ color: "#232429", roughness: 0.95, metalness: 0.05, flatShading: false });
      const rocks: { m: THREE.Mesh; r: number; a: number; y: number; z: number; s: number; spin: THREE.Vector3 }[] = [];
      const N = small ? 8 : 11;
      for (let i = 0; i < N; i++) {
        const m = new THREE.Mesh(rockGeo(i * 1.37 + 0.5), rockMat);
        const s = 0.32 + hash(i, 2, 3) * 0.5;
        m.scale.setScalar(s);
        const r = { m, r: 3.7 + hash(i, 5, 1) * 1.8, a: (i / N) * Math.PI * 2 + hash(i, 1, 1) * 0.4, y: (hash(i, 9, 4) - 0.5) * 1.4, z: (hash(i, 3, 8) - 0.5) * 2.4, s, spin: new THREE.Vector3(hash(i, 1, 2) - 0.5, hash(i, 2, 1) - 0.5, hash(i, 3, 3) - 0.5).multiplyScalar(0.5) };
        rocks.push(r);
        sc.add(m);
      }
      /* luz: os feixes iluminam as rochas por dentro, uma luz fria de recorte por trás */
      const lL = new THREE.PointLight(LIME, 11, 14, 1.6); lL.position.set(-0.6, 0.6, 1.2); sc.add(lL);
      const lC = new THREE.PointLight(CYAN, 13, 14, 1.6); lC.position.set(0.6, -0.5, 1.2); sc.add(lC);
      const lW = new THREE.PointLight("#ffffff", 5, 9, 2); lW.position.set(0, 0, 0.6); sc.add(lW);
      const rim = new THREE.DirectionalLight("#9fb6c4", 0.7); rim.position.set(-3, 5, -6); sc.add(rim);
      sc.add(new THREE.AmbientLight("#1b2228", 0.6));

      /* poeira */
      const PN = small ? 900 : 2200, pos = new Float32Array(PN * 3), sd = new Float32Array(PN);
      for (let i = 0; i < PN; i++) { pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = (Math.random() - 0.5) * 18; pos[i * 3 + 2] = (Math.random() - 0.5) * 26 - 4; sd[i] = Math.random(); }
      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      pg.setAttribute("sd", new THREE.BufferAttribute(sd, 1));
      const pm = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uP: { value: gl.getPixelRatio() } },
        vertexShader: `attribute float sd;uniform float uT;uniform float uP;varying float vA;varying float vS;void main(){vec3 p=position;p.y+=sin(uT*.15+sd*30.)*.25;p.x+=cos(uT*.11+sd*20.)*.25;
          vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float k=(.6+sd*1.6)*uP;gl_PointSize=k*(14./-mv.z);vA=(.35+.65*sd)*smoothstep(30.,4.,-mv.z);vS=sd;}`,
        fragmentShader: `precision highp float;varying float vA;varying float vS;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d)*vA*(.4+.6*sin(vS*80.)*sin(vS*80.));
          vec3 c=vS<.12?vec3(.74,.94,.41):vS<.24?vec3(.33,.86,.91):vec3(.85,.9,.92);gl_FragColor=vec4(c*a,1.);}`,
      });
      sc.add(new THREE.Points(pg, pm));

      /* rato e scroll */
      let mx = 0, my = 0, tx = 0, ty = 0, sy = 0;
      const onMove = (e: PointerEvent) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; };
      const onScroll = () => { sy = Math.min(1.6, scrollY / Math.max(1, innerHeight)); };
      addEventListener("pointermove", onMove, { passive: true });
      addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      const size = () => { const w = el.clientWidth, h = el.clientHeight; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
      const ro = new ResizeObserver(size); ro.observe(el); size();

      let raf = 0, t0 = performance.now(), visible = true;
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); io.observe(el);
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (!visible || document.hidden) return;
        const t = calm ? 8 : (now - t0) / 1000;
        mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
        const wide = cam.aspect > 1;
        const ox = wide ? 2.6 : 0, oy = wide ? 0.2 : 1.6; // o X fica à direita do título no computador, por cima no telemóvel
        const dz = (wide ? 11.5 : 15) - sy * 6.5;
        cam.position.set(ox + mx * 1.6 - sy * 0.8, oy - my * 1.1 + sy * 0.4, dz);
        cam.lookAt(ox * 0.85 - sy * 0.9, oy * 0.9, 0);
        beams.position.set(ox, oy, 0); flare.position.set(ox, oy, 0.05); flare.lookAt(cam.position);
        lL.position.set(ox - 0.7, oy + 0.6, 1.2); lC.position.set(ox + 0.7, oy - 0.5, 1.2); lW.position.set(ox, oy, 0.7);
        for (const m of mats) m.uniforms.uT.value = t;
        flareMat.uniforms.uT.value = t; pm.uniforms.uT.value = t;
        for (const r of rocks) {
          const a = r.a + t * 0.05;
          r.m.position.set(ox + Math.cos(a) * r.r, oy + r.y + Math.sin(t * 0.4 + r.a * 3) * 0.12 + Math.sin(a) * r.r * 0.55, r.z + Math.sin(a) * 1.2);
          r.m.rotation.x += r.spin.x * 0.008; r.m.rotation.y += r.spin.y * 0.008; r.m.rotation.z += r.spin.z * 0.008;
        }
        gl.domElement.style.opacity = String(soft ? Math.max(0.22, 0.55 - sy * 0.25) : Math.max(0.28, 1 - Math.max(0, sy - 0.55) * 1.1));
        gl.render(sc, cam);
      };
      raf = requestAnimationFrame(frame);
      stop = () => {
        cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
        removeEventListener("pointermove", onMove); removeEventListener("scroll", onScroll);
        gl.dispose(); gl.domElement.remove();
      };
    })();
    return () => { dead = true; stop(); };
  }, [soft]);
  return <div ref={host} className="future-scene" aria-hidden="true" />;
}
