import { useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export const SHOE_URL = '/models/shoe.glb';
useGLTF.preload(SHOE_URL);

/**
 * Photoreal sneaker (GLB). The file ships with 3 colourways; we load each colourway's colour texture and
 * re-tint it to the KV palette so every section can show a different-looking shoe from ONE small file:
 *   variant 0  blue  → caramel          variant 1  dusty pink → cream
 *   variant 2  red accents → gold (black & white kept)   variant 3  blue → burgundy
 * Model: "MaterialsVariantsShoe" by Wayfair, CC BY 4.0 (KhronosGroup/glTF-Sample-Models).
 */
const TEXTURE_INDEX = { 0: 0, 1: 3, 2: 4, 3: 0 };
const inHue = (lo, hi) => (h) => h >= lo && h <= hi;
const isRed = (h) => h >= 330 || h <= 25;
const TINTS = {
  0: { test: inHue(160, 270), hue: 28, sMul: 0.62, sMax: 0.5, lMul: 1.3, lMax: 0.58, minD: 0.12 },
  1: { test: isRed, hue: 36, sMul: 0.55, sMax: 0.38, lMul: 1.1, lMax: 0.82, minD: 0.07 },
  2: { test: isRed, hue: 42, sMul: 0.95, sMax: 0.68, lMul: 1.15, lMax: 0.6, minD: 0.2 },
  3: { test: inHue(160, 270), hue: 352, sMul: 0.62, sMax: 0.52, lMul: 1.1, lMax: 0.4, minD: 0.12 }, // deep burgundy
};

function recolor(src, cfg) {
  const img = src?.image;
  if (!img || !img.width) return src;
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, cv.width, cv.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < cfg.minD) continue;                       // white / grey / black stay as they are
    const l = (max + min) / 2;
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
    if (!cfg.test(h)) continue;
    const ns = Math.min(s * cfg.sMul, cfg.sMax);
    const nl = Math.min(l * cfg.lMul, cfg.lMax);
    const a = ns * Math.min(nl, 1 - nl);
    const f = (n) => { const k = (n + cfg.hue / 30) % 12; return nl - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
    px[i] = f(0) * 255; px[i + 1] = f(8) * 255; px[i + 2] = f(4) * 255;
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = src.wrapS; tex.wrapT = src.wrapT; tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const cache = new Map();
const tinted = (parser, variant) => {
  if (!cache.has(variant)) cache.set(variant, parser.getDependency('texture', TEXTURE_INDEX[variant]).then((t) => recolor(t, TINTS[variant])));
  return cache.get(variant);
};

export default function RealisticShoe({ variant = 0, length = 4.2, ...props }) {
  const { scene, parser } = useGLTF(SHOE_URL);
  const [map, setMap] = useState(null);

  useEffect(() => {
    let alive = true;
    tinted(parser, variant).then((m) => { if (alive) setMap(m); }).catch(() => {});
    return () => { alive = false; };
  }, [parser, variant]);

  const object = useMemo(() => {
    if (!map) return null;
    const root = scene.clone(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      const m = (Array.isArray(o.material) ? o.material[0] : o.material).clone();
      m.map = map;
      m.envMapIntensity = 1.35;
      if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0, 0.2);
      if ('roughness' in m) m.roughness = Math.min(Math.max(m.roughness ?? 0.6, 0.35), 0.75);
      m.needsUpdate = true;
      o.material = m;
    });
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    root.position.sub(center);
    const wrapper = new THREE.Group();
    wrapper.add(root);
    wrapper.scale.setScalar(length / Math.max(size.x, size.z));
    if (size.z > size.x) wrapper.rotation.y = Math.PI / 2;
    return wrapper;
  }, [scene, map, length]);

  return object ? <group {...props}><primitive object={object} /></group> : null;
}
