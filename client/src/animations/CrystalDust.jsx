import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

/*
 * Lightweight crystal-particle background for every page except Home (Home has the full crystal world).
 *   density="calm"    → very small, very dim crystals (admin dashboard)
 *   density="subtle"  → small, dim crystals (shop, cart, checkout, forms…)
 *   density="rich"    → more and bigger crystals + gold sparkles (About)
 * One instanced mesh = one draw call. Crystals drift upward, spin, parallax with scroll and with the cursor.
 */
const wrap = (v, m) => ((v % m) + m) % m;
const rng = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const PALETTE = ['#a9722f', '#c08a3e', '#8a5a2b', '#b98a50', '#d4a24c', '#6f4a32', '#c9a35a'];
const CAM_Z = 8;

const PRESETS = {
  calm: { count: 26, mobile: 12, size: [0.04, 0.12], opacity: 0.3, sparkles: 0 },        // admin: data-heavy pages, keep it very quiet
  subtle: { count: 34, mobile: 16, size: [0.05, 0.15], opacity: 0.42, sparkles: 0 },
  rich: { count: 76, mobile: 34, size: [0.06, 0.26], opacity: 0.6, sparkles: 70 },
};

function Crystals({ preset, mouse, mobile }) {
  const ref = useRef();
  const group = useRef();
  const light = useRef();
  const { viewport } = useThree();
  const count = mobile ? preset.mobile : preset.count;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#ffffff', metalness: 0.35, roughness: 0.22, flatShading: true, transparent: true, opacity: preset.opacity,
    depthWrite: false, side: THREE.DoubleSide, emissive: '#2a1606', emissiveIntensity: 0.45,
  }), [preset.opacity]);

  const items = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, () => ({
      nx: (r() * 2 - 1) * 1.1, by: r() * 2.2, z: -12 + r() * 13, e: 1.3 + r() * 2,
      s: preset.size[0] + r() * (preset.size[1] - preset.size[0]),
      rx: r() * 6, ry: r() * 6, rz: r() * 6, sp: (r() * 0.35 + 0.08) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, rise: 0.015 + r() * 0.03,
      c: PALETTE[Math.floor(r() * PALETTE.length)],
    }));
  }, [count, preset.size]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    items.forEach((it, i) => ref.current.setColorAt(i, col.set(it.c)));
    ref.current.instanceColor.needsUpdate = true;
  }, [items]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const scrolled = window.scrollY / window.innerHeight;
    items.forEach((it, i) => {
      const persp = (CAM_Z - it.z) / CAM_Z;
      const pf = 0.25 + 0.5 * ((it.z + 12) / 13);                                  // far = slower scroll parallax
      const sy = wrap(it.by + t * it.rise - scrolled * pf, 2.2) - 1.1;             // slow upward drift, wraps endlessly
      dummy.position.set(it.nx * (viewport.width / 2) * persp, sy * viewport.height * persp + Math.sin(t * 0.7 + it.ph) * 0.1, it.z);
      dummy.rotation.set(it.rx + t * it.sp * 0.5, it.ry + t * it.sp, it.rz + t * it.sp * 0.3);
      dummy.scale.set(it.s * persp, it.s * it.e * persp, it.s * persp);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    // gentle cursor parallax + a warm light under the cursor so facets glint
    group.current.position.x = THREE.MathUtils.damp(group.current.position.x, -mouse.current.x * 0.25, 3, delta);
    group.current.position.y = THREE.MathUtils.damp(group.current.position.y, mouse.current.y * 0.18, 3, delta);
    light.current.position.set(mouse.current.x * viewport.width * 0.5, -mouse.current.y * viewport.height * 0.5, 3.5);
  });

  return (
    <>
      <pointLight ref={light} intensity={30} distance={16} decay={2} color="#ffbf66" />
      <group ref={group}>
        <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
          <octahedronGeometry args={[1, 0]} />
          <primitive object={material} attach="material" />
        </instancedMesh>
        {preset.sparkles > 0 && !mobile && <Sparkles count={preset.sparkles} scale={[viewport.width, viewport.height, 4]} size={3.2} speed={0.35} opacity={0.7} color="#f2d18a" />}
      </group>
    </>
  );
}

export default function CrystalDust({ density = 'subtle' }) {
  const mouse = useRef({ x: 0, y: 0 });
  const mobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const preset = PRESETS[density] || PRESETS.subtle;

  useEffect(() => {
    const move = (e) => { mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1; mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('mousemove', move, { passive: true });
    return () => window.removeEventListener('mousemove', move);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.4]}
      camera={{ position: [0, 0, CAM_Z], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 6, 5]} intensity={1.6} color="#ffe2b8" />
      <pointLight position={[-6, -2, 3]} intensity={25} color="#ff9d4d" distance={18} />
      <Crystals preset={preset} mouse={mouse} mobile={mobile} />
    </Canvas>
  );
}
