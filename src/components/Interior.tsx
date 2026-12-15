import { useEffect, useRef } from 'react';
import * as T from 'three';
import { ZoneConfig } from '../data/argosData';

export interface Exhibit {
  imageUrl?: string;
  title: string;
  client: string;
  year: string;
  color: string;
}

// Original typographic plates, distinct from commissioned event photography.
function plate(item: Exhibit, index: number, zone: ZoneConfig) {
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = 720;
  const g = canvas.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1440, 720);
  grad.addColorStop(0, '#080d17');
  grad.addColorStop(0.55, '#121927');
  grad.addColorStop(1, item.color);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1440, 720);
  g.save();
  g.translate(1100, 355);
  g.rotate(index * 0.62 - 0.4);
  for (let i = 0; i < 54; i++) {
    g.rotate(0.018 + index * 0.004);
    g.strokeStyle = i % 6 ? item.color : '#fff';
    g.lineWidth = i % 6 ? 2 : 5;
    g.beginPath();
    if (index % 2) g.rect(-225 + i * 2, -250, 440 - i * 3, 500);
    else g.ellipse(i * 2, 0, 90 + i * 4, 310, 0, 0, 2 * Math.PI);
    g.stroke();
  }
  g.restore();
  g.fillStyle = item.color;
  g.font = 'bold 30px monospace';
  g.fillText('ARGOS    /    ' + zone.titleEn, 64, 85, 760);
  g.font = 'bold 320px Arial';
  g.fillText(String(index + 1).padStart(2, '0'), 44, 427);
  g.fillStyle = '#fff';
  g.font = 'bold 60px sans-serif';
  g.fillText(item.client, 64, 548, 720);
  g.font = '32px monospace';
  g.fillText(item.year + '    /    ' + zone.architectureTag, 64, 650, 730);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const pitch = 10;
function buildRoom(scene: T.Scene, zone: ZoneConfig, items: Exhibit[]) {
  const solid = (color: string) =>
    new T.MeshStandardMaterial({ color, roughness: 0.53, metalness: 0.22 });
  const lit = (color: string) => new T.MeshBasicMaterial({ color });
  const steel = solid('#516077'),
    wall = solid('#222c41'),
    dark = solid('#101622');
  const white = lit('#f2f7ff'),
    accent = lit(zone.color);
  const cube = new T.BoxGeometry();
  const box = (
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const obj = new T.Mesh(cube, mat);
    obj.scale.set(w, h, d);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  };
  const width = items.length * pitch,
    mid = (width - pitch) / 2;
  scene.background = new T.Color('#080c14');
  scene.add(new T.HemisphereLight(0xf3f7ff, 0x647096, 1.25));
  const key = new T.DirectionalLight(0xe5f2ff, 1.6);
  key.position.set(-3, 8, 5);
  scene.add(key);
  const pool = new T.PointLight(zone.color, 65, 12);
  scene.add(pool);
  box(scene, wall, mid, -0.12, 7, width, 0.24, 18);
  box(scene, dark, mid, 7, 7, width, 0.2, 18);
  box(scene, wall, mid, 3.5, -1.5, width, 7, 0.3);
  for (const x of [-5, width - 5]) box(scene, wall, x, 3.5, 7, 0.2, 7, 18);
  for (let z = 1; z < 15; z += 2) box(scene, dark, mid, 0.006, z, width, 0.01, 0.022);
  for (let x = -5; x < width - 5; x += 2) box(scene, dark, x, 0.006, 7, 0.022, 0.01, 18);

  const screens: T.Mesh[] = [];
  items.forEach((item, i) => {
    const bay = new T.Group();
    bay.position.x = i * pitch;
    scene.add(bay);
    const edge = lit(item.color);
    for (const sign of [-1, 1]) {
      const x = sign * 4.4;
      box(bay, steel, x, 3.4, 0.4, 0.38, 6.8, 1.8);
      box(bay, edge, x, 3.45, 1.32, 0.035, 5.9, 0.03);
      box(bay, steel, x, 6.62, 6, 0.38, 0.45, 14);
      box(bay, white, x, 6.38, 6, 0.08, 0.03, 13);
      box(bay, edge, sign * 3.92, 0.018, 3.3, 0.04, 0.02, 6.5);
    }
    box(bay, dark, 0, 0.15, 1.3, 8.5, 0.3, 4.8);
    box(bay, edge, 0, 0.21, 3.71, 8.3, 0.032, 0.02);
    box(bay, steel, 0, 3.2, 0, 7.28, 3.78, 0.5);
    const screen = new T.Mesh(
      new T.PlaneGeometry(7, 3.5),
      new T.MeshBasicMaterial({ map: plate(item, i, zone) }),
    );
    screen.position.set(0, 3.2, 0.26);
    screen.userData.index = i;
    screens.push(screen);
    bay.add(screen);
    box(bay, white, 0, 5.45, 0.5, 6.9, 0.05, 0.15);
    const ring = (radius: number, y: number, z: number, mat: T.Material, horizontal = false) => {
      const mesh = new T.Mesh(new T.TorusGeometry(radius, 0.055, 8, 80), mat);
      mesh.position.set(0, y, z);
      if (horizontal) mesh.rotation.x = Math.PI / 2;
      bay.add(mesh);
      return mesh;
    };
    switch (zone.id) {
      case 'hub':
        for (let k = 0; k < 3; k++) ring(2.9 - k * 0.46, 5.85 + k * 0.32, 3.2, edge, true);
        for (let k = 0; k < 3; k++) box(bay, steel, 0, 0.12 + k * 0.12, 4 - k * 0.25, 6 - k, 0.12, 1.4);
        break;
      case 'exhibition':
        for (let k = 0; k < 14; k++)
          box(bay, steel, -3.9 + k * 0.6, 5.95, 1, 0.07, 0.87, 0.07).rotation.z = k % 2 ? 0.75 : -0.75;
        for (const x of [-2.65, 2.65]) {
          box(bay, wall, x, 0.88, 3, 1.8, 1.16, 1);
          box(bay, edge, x, 1.47, 3, 1.85, 0.06, 1.05);
          box(bay, steel, x, 1.75, 3, 0.78, 0.49, 0.12).rotation.x = -0.32;
        }
        break;
      case 'ceremony':
        box(bay, solid('#162d72'), 0, 0.025, 7, 2.8, 0.02, 6.6);
        for (let k = 0; k < 4; k++) {
          box(bay, steel, 0, 0.04 + k * 0.08, 4.58 - k * 0.24, 5, 0.08, 0.25);
          for (const x of [-2.4, 2.4]) {
            box(bay, steel, x, 0.57, 5 + k * 1.4, 0.09, 1.14, 0.09);
            box(bay, white, x, 1.17, 5 + k * 1.4, 0.14, 0.08, 0.14);
          }
        }
        for (const x of [-3.55, 3.55]) box(bay, solid('#263f85'), x, 3.45, 1.25, 0.68, 5.2, 0.12);
        break;
      case 'popup':
        for (let k = 0; k < 3; k++) ring(3.95, 2.1, 1 + k * 0.75, k === 1 ? white : edge);
        for (const x of [-2.58, 2.58]) {
          const stand = new T.Mesh(new T.CylinderGeometry(0.67, 0.67, 1, 40), steel);
          stand.position.set(x, 0.8, 3);
          const jewel = new T.Mesh(new T.IcosahedronGeometry(0.45), solid(zone.color));
          jewel.position.set(x, 1.85, 3);
          bay.add(stand, jewel);
        }
        break;
      case 'corporate':
        for (const sign of [-1, 1])
          for (let row = 0; row < 3; row++)
            for (let col = 0; col < 3; col++) {
              const x = sign * (1.3 + col * 0.96),
                z = 5 + row * 1.35;
              box(bay, dark, x, 0.4, z, 0.82, 0.65, 0.74);
              box(bay, steel, x, 0.86, z + 0.32, 0.82, 0.68, 0.15).rotation.x = 0.12;
            }
        box(bay, steel, -2.56, 0.96, 2, 1, 1.32, 0.6);
        box(bay, edge, -2.56, 1.65, 2, 1.1, 0.07, 0.68);
        break;
      case 'strategy':
        for (const sign of [-1, 1]) {
          const x = sign * 3.7;
          for (let k = 0; k < 7; k++) {
            box(bay, steel, x, 0.4 + k * 0.72, 3, 1, 0.07, 4);
            for (let j = 0; j < 6; j++)
              box(bay, (j + k) % 5 ? wall : edge, x, 0.72 + k * 0.72, 1.5 + j * 0.55, 0.8, 0.55, 0.43);
          }
        }
        box(bay, steel, 0, 0.56, 4, 3.5, 1.1, 1.6);
        box(bay, white, 0, 1.13, 4, 3.6, 0.04, 1.7);
        for (let k = -2; k <= 2; k++) box(bay, k === 0 ? edge : dark, k * 0.63, 1.17, 4, 0.51, 0.04, 1);
        break;
      case 'film':
        for (let k = 0; k < 5; k++) {
          const z = 1.4 + k * 1.55;
          for (const x of [-4, 4]) box(bay, edge, x, 3, z, 0.065, 6, 0.065);
          box(bay, edge, 0, 6, z, 8, 0.065, 0.065);
        }
        for (const y of [1.14, 5.26])
          for (let k = 0; k < 24; k++) box(bay, white, -3.45 + k * 0.3, y, 0.34, 0.14, 0.12, 0.025);
        break;
    }
  });
  return { screens, pool };
}

export function Interior({
  zone,
  items,
  index,
  onSelect,
}: {
  zone: ZoneConfig;
  items: Exhibit[];
  index: number;
  onSelect: (i: number) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const redraw = useRef<() => void>(() => {});
  const current = useRef(index);
  current.current = index;
  useEffect(() => {
    const el = host.current!;
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const camera = new T.PerspectiveCamera(48, 1, 0.1, 100);
    const scene = new T.Scene();
    const { screens, pool } = buildRoom(scene, zone, items);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    const loader = new T.TextureLoader();
    items.forEach((item, i) => {
      if (!item.imageUrl) return;
      loader.load(item.imageUrl, (map) => {
        if (disposed) {
          map.dispose();
          return;
        }
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
        const screen = screens[i];
        const mat = screen.material as T.MeshBasicMaterial;
        mat.map?.dispose();
        mat.map = map;
        const ratio = map.image.width / map.image.height;
        screen.scale.set(Math.min(1, ratio / 2), Math.min(1, 2 / ratio), 1);
        invalidate();
      });
    });

    // Sliding doors sit across the camera path, in front of the first bay.
    const doorway = new T.Group();
    scene.add(doorway);
    const leaves = [-1, 1].map((side) => {
      const leaf = new T.Group();
      doorway.add(leaf);
      const panel = new T.Mesh(
        new T.BoxGeometry(22, 10, 0.25),
        new T.MeshStandardMaterial({ color: 0x192436, metalness: 0.45, roughness: 0.5 }),
      );
      panel.position.x = side * 11;
      leaf.add(panel);
      for (const offset of [0.025, 0.17, 1.7]) {
        const strip = new T.Mesh(
          new T.BoxGeometry(offset === 0.025 ? 0.04 : 0.012, 10, 0.04),
          new T.MeshBasicMaterial({ color: zone.color }),
        );
        strip.position.set(side * offset, 0, 0.14);
        leaf.add(strip);
      }
      for (const y of [-1.35, 1.35]) {
        const trim = new T.Mesh(
          new T.BoxGeometry(22, 0.035, 0.06),
          new T.MeshBasicMaterial({ color: 0x53637c }),
        );
        trim.position.set(side * 11, y, 0.13);
        leaf.add(trim);
      }
      return leaf;
    });
    let start: number | undefined;
    let x = current.current * pitch,
      frame = 0;
    let drag: number | null = null,
      shift = 0;
    const draw = () => {
      frame = 0;
      const target = current.current * pitch + shift;
      x = reduced ? target : T.MathUtils.lerp(x, target, 0.13);
      const now = performance.now();
      start ??= now;
      const progress = reduced ? 1 : Math.min(1, (now - start) / 1450);
      const travel = T.MathUtils.smootherstep(progress, 0.12, 1);
      const depth = 7.5 * (1 - travel);
      const opening = T.MathUtils.smoothstep(progress, 0.08, 0.72);
      doorway.visible = depth > 2.5;
      leaves.forEach((leaf, i) => (leaf.position.x = (i ? 1 : -1) * opening * 2.65));
      camera.fov = 48 + 13 * Math.sin(Math.PI * travel);
      camera.updateProjectionMatrix();
      const distance = Math.max(10.35, 4.15 / (camera.aspect * Math.tan((Math.PI * camera.fov) / 360)));
      doorway.position.set(0.32, 2.88, distance + 2.5);
      camera.position.set(x + 0.32, 2.88, distance + depth);
      camera.lookAt(x, 2.85, 0);
      pool.position.set(x, 3.6, 3.2);
      renderer.render(scene, camera);
      if (Math.abs(target - x) > 0.002 || depth > 0.002) invalidate();
    };
    function invalidate() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      invalidate();
    });
    observer.observe(el);
    el.onpointerdown = (e) => {
      drag = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (drag === null) return;
      shift = T.MathUtils.clamp(((drag - e.clientX) * pitch) / el.clientWidth, -3, 3);
      invalidate();
    };
    el.onpointercancel = () => {
      drag = null;
      shift = 0;
      invalidate();
    };
    el.onpointerup = (e) => {
      if (drag === null) return;
      const delta = drag - e.clientX;
      drag = null;
      shift = 0;
      if (Math.abs(delta) > 32)
        onSelect(T.MathUtils.clamp(current.current + Math.sign(delta), 0, items.length - 1));
      else {
        const rect = el.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            1 - ((e.clientY - rect.top) / rect.height) * 2,
          ),
          camera,
        );
        const hit = ray.intersectObjects(screens)[0];
        if (hit) onSelect(hit.object.userData.index);
      }
      invalidate();
    };
    redraw.current = invalidate;
    return () => {
      disposed = true;
      observer.disconnect();
      redraw.current = () => {};
      cancelAnimationFrame(frame);
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [zone, items, onSelect]);
  useEffect(() => {
    redraw.current();
  }, [index]);
  return (
    <div
      ref={host}
      className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
      aria-label="3D 전시 공간"
    />
  );
}
