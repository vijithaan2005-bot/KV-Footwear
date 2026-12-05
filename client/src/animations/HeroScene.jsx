import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import RealisticShoe from './RealisticShoe';
import ErrorBoundary from '../components/ui/ErrorBoundary';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (v, m) => ((v % m) + m) % m;
const { lerp, damp } = THREE.MathUtils;
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const PALETTE = ['#a9722f', '#c08a3e', '#8a5a2b', '#b98a50', '#d4a24c', '#6f4a32', '#a9722f', '#c9a35a'];
const CAM_Z = 8;

/*
 * WHAT YOU SEE
 *  1. A crystal world behind everything: floating faceted crystals + crystal clusters (geodes) that drift, spin, glint
 *     under a light that follows your cursor, and slide at different speeds as you scroll (parallax depth).
 *  2. One hero shoe wrapped in gold particles and orbiting crystals. As you scroll it travels down the page and docks in
 *     each section (<StageLane data-side data-variant>). Between stops it shatters into crystal shards and re-forms
 *     as a different colourway.
 */

function useCrystalMaterial() {
  return useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: 0.25, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, flatShading: true,
    transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5, emissive: '#2a1606', emissiveIntensity: 0.4,
  }), []);
}

/* Floating crystal field (instanced = one draw call). Wraps vertically so the page is always full of crystals. */
function CrystalField({ count, material }) {
  const ref = useRef();
  const { viewport } = useThree();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const items = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: count }, () => ({
      nx: (r() * 2 - 1) * 1.1, by: r() * 2.4, z: -14 + r() * 15.5, s: 0.08 + r() * 0.26, e: 1.3 + r() * 2.2,
      rx: r() * 6, ry: r() * 6, rz: r() * 6, sp: (r() * 0.4 + 0.1) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, c: PALETTE[Math.floor(r() * PALETTE.length)],
    }));
  }, [count]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    items.forEach((it, i) => ref.current.setColorAt(i, col.set(it.c)));
    ref.current.instanceColor.needsUpdate = true;
  }, [items]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const scrolled = window.scrollY / window.innerHeight;           // screens scrolled
    items.forEach((it, i) => {
      const persp = (CAM_Z - it.z) / CAM_Z;                          // keeps apparent size/position stable at any depth
      const pf = 0.3 + 0.7 * ((it.z + 14) / 15.5);                   // far crystals scroll slower than near ones
      const sy = wrap(it.by - scrolled * pf, 2.4) - 1.2;             // -1.2 .. 1.2 screens (visible: ±0.5)
      dummy.position.set(it.nx * (viewport.width / 2) * persp, sy * viewport.height * persp + Math.sin(t * 0.6 + it.ph) * 0.15, it.z);
      dummy.rotation.set(it.rx + t * it.sp * 0.5, it.ry + t * it.sp, it.rz + t * it.sp * 0.3);
      dummy.scale.set(it.s * persp, it.s * it.e * persp, it.s * persp);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <primitive object={material} attach="material" />
    </instancedMesh>
  );
}

/* A crystal cluster: shards fanning out of one base, like a geode. */
function Geode({ side, by, z, size, seed, material }) {
  const g = useRef();
  const { viewport } = useThree();
  const shards = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + r() * 0.6;
      const tilt = 0.2 + r() * 0.85;
      return { rot: [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt], len: 0.6 + r() * 0.9, w: 0.1 + r() * 0.08, c: Math.floor(r() * PALETTE.length) };
    });
  }, [seed]);
  const mats = useMemo(() => PALETTE.map((c) => { const m = material.clone(); m.color = new THREE.Color(c); return m; }), [material]);

  useFrame((state) => {
    const persp = (CAM_Z - z) / CAM_Z;
    const pf = 0.3 + 0.7 * ((z + 14) / 15.5);
    const sy = wrap(by - (window.scrollY / window.innerHeight) * pf, 2.4) - 1.2;
    g.current.position.set(side * (viewport.width / 2) * persp * 0.86, sy * viewport.height * persp, z);
    g.current.rotation.set(0, state.clock.elapsedTime * 0.18 + seed, -side * 0.7);
    g.current.scale.setScalar(size * persp);
  });

  return (
    <group ref={g}>
      {shards.map((s, i) => (
        <group key={i} rotation={s.rot}>
          <mesh position={[0, s.len, 0]} scale={[s.w, s.len, s.w]} material={mats[s.c]}><octahedronGeometry args={[1, 0]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function SoftShadow() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 6, 128, 128, 126);
    gr.addColorStop(0, 'rgba(12,5,2,0.75)'); gr.addColorStop(0.55, 'rgba(12,5,2,0.3)'); gr.addColorStop(1, 'rgba(12,5,2,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <mesh position={[0, -1.38, -0.4]} scale={[4.6, 0.8, 1]} renderOrder={-1}>
      <planeGeometry args={[1, 1]} /><meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* Small gold crystals orbiting the shoe. */
function OrbitCrystals({ gold }) {
  const refs = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((m, i) => {
      const a = t * 0.55 + i * ((Math.PI * 2) / 14);
      m.position.set(Math.cos(a) * 3.4, Math.sin(a * 2 + i) * 0.45 + Math.sin(a) * 0.3, Math.sin(a) * 2);
      m.rotation.set(t + i, t * 0.7, i);
    });
  });
  return (
    <group rotation={[0.28, 0, 0.16]}>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} ref={(el) => { refs.current[i] = el; }} scale={[0.07, 0.15 + (i % 3) * 0.05, 0.07]} material={gold}><octahedronGeometry args={[1, 0]} /></mesh>
      ))}
    </group>
  );
}

function readStops() {
  return [...document.querySelectorAll('[data-stage]')]
    .map((el) => {
      const r = el.getBoundingClientRect();
      const side = el.dataset.side || 'right';
      return { y: r.top + window.scrollY + r.height / 2, side, variant: side === 'hide' ? -1 : Number(el.dataset.variant || 0) }; // 'hide' = no shoe over this section
    })
    .sort((a, b) => a.y - b.y);
}

const VARIANTS = [0, 1, 2, 3];

function ShoeRig({ mouse, gold }) {
  const outer = useRef();
  const inner = useRef();
  const burst = useRef();
  const dust = useRef();
  const groups = useRef([]);
  const shardRefs = useRef([]);
  const stops = useRef([]);
  const cur = useRef({ x: 0, y: 0, s: 0.001, ry: 0, rx: 0 });
  const { viewport, size } = useThree();
  const shards = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: 30 }, () => ({ dir: new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 1.2 - 0.2).normalize(), sz: 0.1 + r() * 0.2, spin: (r() - 0.5) * 7 }));
  }, []);

  useEffect(() => {
    const refresh = () => { stops.current = readStops(); };
    refresh();
    const id = setInterval(refresh, 500); // layout shifts while images / products load
    window.addEventListener('resize', refresh);
    return () => { clearInterval(id); window.removeEventListener('resize', refresh); };
  }, []);

  useFrame((state, dt) => {
    const A = stops.current;
    if (!A.length) return;
    const vhPx = window.innerHeight;
    const mobile = size.width < 768;
    const time = state.clock.elapsedTime;
    const c = window.scrollY + vhPx / 2;

    let i = 0;
    while (i < A.length - 1 && c >= A[i + 1].y) i += 1;
    const a = A[i];
    const b = A[Math.min(i + 1, A.length - 1)];
    const p = a === b ? 0 : clamp((c - a.y) / Math.max(b.y - a.y, 1), 0, 1);
    const t = smooth(clamp((p - 0.28) / 0.44, 0, 1));          // dock for the first / last 28% of each hop

    const base = (mobile ? Math.min(viewport.width * 0.85, viewport.height * 0.34) : Math.min(viewport.width * 0.5, viewport.height * 0.9)) / 4.6;
    const place = (s) => {
      if (mobile) return { x: 0, y: viewport.height * 0.2 };      // copy sits in the lower half on phones
      return { x: s.side === 'left' ? -viewport.width * 0.24 : s.side === 'right' ? viewport.width * 0.24 : 0, y: s.side === 'center' ? viewport.height * 0.16 : 0 };
    };
    const pa = place(a), pb = place(b);
    const tx = lerp(pa.x, pb.x, t);
    const ty = lerp(pa.y, pb.y, t) + Math.sin(t * Math.PI) * 0.3 + Math.sin(time * 1.3) * 0.08;

    // swap: outgoing shoe spins away & shrinks, incoming one spins in & grows – with a crystal burst in the middle
    const w = [0, 0, 0, 0];
    if (a.variant === b.variant) { if (a.variant >= 0) w[a.variant] = 1; }
    else {
      if (a.variant >= 0) w[a.variant] = 1 - smooth(clamp((t - 0.12) / 0.38, 0, 1));
      if (b.variant >= 0) w[b.variant] = smooth(clamp((t - 0.5) / 0.38, 0, 1));
    }
    VARIANTS.forEach((v) => {
      const g = groups.current[v];
      if (!g) return;
      g.visible = w[v] > 0.02;
      g.scale.setScalar(Math.max(w[v], 0.0001));
      g.rotation.y = (1 - w[v]) * (v === a.variant ? 1 : -1) * Math.PI * 0.8;
    });

    const u = a.variant === b.variant ? 0 : clamp((t - 0.3) / 0.4, 0, 1);
    burst.current.visible = u > 0 && u < 1;
    if (burst.current.visible) {
      shards.forEach((s, k) => {
        const m = shardRefs.current[k];
        m.position.copy(s.dir).multiplyScalar(0.8 + u * 3.6);
        m.scale.setScalar(Math.sin(u * Math.PI) * s.sz * 1.6 + 0.0001);
        m.rotation.set(time * s.spin, time * s.spin * 0.6, 0);
      });
    }

    const ts = base * (1 + 0.1 * Math.sin(u * Math.PI));
    const tRy = time * 0.45 + (i + t) * Math.PI * 0.85 + mouse.current.x * 0.5;
    const tRx = -mouse.current.y * 0.22;
    const k = cur.current;
    k.x = damp(k.x, tx, 4, dt); k.y = damp(k.y, ty, 4, dt); k.s = damp(k.s, ts, 4, dt);
    k.ry = damp(k.ry, tRy, 6, dt); k.rx = damp(k.rx, tRx, 6, dt);

    outer.current.position.set(k.x, k.y, 0);
    outer.current.scale.setScalar(Math.max(k.s, 0.0001));
    inner.current.rotation.set(k.rx, k.ry, Math.sin(time * 0.8) * 0.03);
    if (dust.current) dust.current.position.y = (window.scrollY / vhPx) * 0.9;
  });

  return (
    <>
      <group ref={dust}><Sparkles count={50} scale={[viewport.width, viewport.height * 1.4, 4]} size={3} speed={0.3} opacity={0.5} color="#d4a24c" /></group>
      <group ref={outer}>
        <group ref={inner}>
          {VARIANTS.map((v) => (
            <group key={v} ref={(el) => { groups.current[v] = el; }}>
              <ErrorBoundary><Suspense fallback={null}><RealisticShoe variant={v} /></Suspense></ErrorBoundary>
            </group>
          ))}
        </group>
        <SoftShadow />
        <Sparkles count={80} scale={[7.5, 4.6, 3.5]} size={4.5} speed={0.55} opacity={0.95} color="#f6d58f" />
        <OrbitCrystals gold={gold} />
        <group ref={burst} visible={false}>
          {shards.map((_, k) => (
            <mesh key={k} ref={(el) => { shardRefs.current[k] = el; }} material={gold}><octahedronGeometry args={[1, 0]} /></mesh>
          ))}
        </group>
      </group>
    </>
  );
}

/* A warm light that follows the cursor so crystal facets glint as you move. */
function CursorLight({ mouse }) {
  const ref = useRef();
  const { viewport } = useThree();
  useFrame(() => { ref.current.position.set(mouse.current.x * viewport.width * 0.5, -mouse.current.y * viewport.height * 0.5, 3.5); });
  return <pointLight ref={ref} intensity={38} distance={16} decay={2} color="#ffbf66" />;
}

function World({ mouse, mobile }) {
  const crystal = useCrystalMaterial();
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e2b559', emissive: '#a8781c', emissiveIntensity: 0.5, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.6 }), []);
  const geodes = useMemo(() => [
    { side: -1, by: 0.1, z: -5, size: 0.8, seed: 3 }, { side: 1, by: 0.65, z: -6, size: 0.95, seed: 11 }, { side: -1, by: 1.25, z: -4.5, size: 0.75, seed: 19 },
    { side: 1, by: 1.8, z: -7, size: 1.0, seed: 27 }, { side: -1, by: 2.2, z: -6, size: 0.85, seed: 35 },
  ], []);
  return (
    <>
      <CrystalField count={mobile ? 30 : 58} material={crystal} />
      {geodes.map((g) => <Geode key={g.seed} {...g} material={crystal} />)}
      <ShoeRig mouse={mouse} gold={gold} />
      <CursorLight mouse={mouse} />
    </>
  );
}

export default function HeroScene() {
  const mouse = useRef({ x: 0, y: 0 });
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
  useEffect(() => {
    const move = (e) => { mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('mousemove', move, { passive: true });
    return () => window.removeEventListener('mousemove', move);
  }, []);

  return (
    <Canvas
      dpr={[1, mobile ? 1.4 : 1.6]}
      camera={{ position: [0, 0, CAM_Z], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ position: 'fixed', inset: 0, zIndex: 10, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 5]} intensity={1.7} color="#ffe2b8" />
      <spotLight position={[-6, 3, 4]} angle={0.5} penumbra={1} intensity={60} color="#d4a24c" />
      <pointLight position={[6, -3, 2]} intensity={25} color="#ff9d4d" distance={18} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={4} color="#ffd9a0" position={[5, 3, 2]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[-5, 4, -3]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#fff1dc" position={[0, 5, 4]} scale={[10, 2, 1]} />
        <Lightformer form="ring" intensity={2} color="#c68642" position={[0, -3, 4]} scale={6} />
      </Environment>
      <World mouse={mouse} mobile={mobile} />
    </Canvas>
  );
}
