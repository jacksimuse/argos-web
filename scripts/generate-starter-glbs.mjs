/**
 * Generates high-detail starter .glb assets for ARGOS WORLD into public/models/.
 * Any of these .glb files can be replaced 1-for-1 with models from
 * Tripo3D, Meshy, SketchUp, C4D, Spline, Poly Haven, or Blender.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill for Node.js so GLTFExporter binary mode works natively
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend();
        else if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const OUT_DIR = path.resolve(process.cwd(), 'public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Shared PBR materials
const matObsidian = new THREE.MeshStandardMaterial({ color: 0x11151e, roughness: 0.3, metalness: 0.78 });
const matSteel = new THREE.MeshStandardMaterial({ color: 0x353e4f, roughness: 0.28, metalness: 0.88 });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0x1f242f, roughness: 0.72, metalness: 0.15 });
const matWhite = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.18 });
const matGlass = new THREE.MeshStandardMaterial({
  color: 0x142033,
  roughness: 0.1,
  metalness: 0.85,
  transparent: true,
  opacity: 0.72,
});
const makeEmissive = (hex, intensity = 2.0) =>
  new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.1,
  });

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

// 1. SCOUT DRONE (Cinema Quad-Rotor with Shrouded Ducts, Gimbal Camera, Landing Skids)
function buildDrone() {
  const g = new THREE.Group();
  const lime = makeEmissive(0xb8ff1a, 2.2);

  // Sculpted central fuselage
  addBox(g, 0.95, 0.28, 1.35, matObsidian, 0, 0.08, 0);
  addBox(g, 0.72, 0.16, 1.05, matWhite, 0, 0.28, 0.05);
  addBox(g, 0.56, 0.05, 0.88, matSteel, 0, 0.37, 0.05);
  // Top telemetry fin
  addBox(g, 0.08, 0.24, 0.38, matObsidian, 0, 0.45, 0.32, -0.3, 0, 0);
  // Side accent light strips
  addBox(g, 0.99, 0.05, 0.7, lime, 0, 0.1, 0);

  // Underslung Cinema Gimbal Camera Pod
  addBox(g, 0.36, 0.22, 0.34, matSteel, 0, -0.18, -0.45);
  addCyl(g, 0.16, 0.19, 0.28, 20, matObsidian, 0, -0.22, -0.68, Math.PI / 2, 0, 0);
  addCyl(g, 0.12, 0.12, 0.06, 20, lime, 0, -0.22, -0.82, Math.PI / 2, 0, 0);

  // Twin Landing Skids
  [-0.44, 0.44].forEach((sx) => {
    addCyl(g, 0.03, 0.03, 1.25, 10, matSteel, sx, -0.42, 0.05, Math.PI / 2, 0, 0);
    addBox(g, 0.04, 0.36, 0.06, matSteel, sx * 0.86, -0.24, -0.25, 0, 0, sx > 0 ? -0.28 : 0.28);
    addBox(g, 0.04, 0.36, 0.06, matSteel, sx * 0.86, -0.24, 0.35, 0, 0, sx > 0 ? -0.28 : 0.28);
  });

  // 4 Diagonal Carbon Arms + Shrouded Ducted Rotors
  const armConfigs = [
    [1, -1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ];
  armConfigs.forEach(([sx, sz]) => {
    const angle = Math.atan2(sx, sz);
    addBox(g, 0.11, 0.08, 1.15, matObsidian, sx * 0.56, 0.1, sz * 0.56, 0, angle, 0);
    const rx = sx * 0.98;
    const rz = sz * 0.98;
    // Outer duct shroud
    const duct = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 28), matSteel);
    duct.rotation.x = Math.PI / 2;
    duct.position.set(rx, 0.16, rz);
    g.add(duct);
    // Glowing inner thruster ring
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 28), lime);
    glow.rotation.x = Math.PI / 2;
    glow.position.set(rx, 0.16, rz);
    g.add(glow);
    // Motor hub + cross blades
    addCyl(g, 0.08, 0.1, 0.16, 12, matObsidian, rx, 0.16, rz);
    addBox(g, 0.64, 0.015, 0.07, matWhite, rx, 0.21, rz, 0, 0.5, 0);
    addBox(g, 0.64, 0.015, 0.07, matWhite, rx, 0.21, rz, 0, -1.07, 0);
  });

  return g;
}

// 2. HUB: Brutalist Split-Monolith ARGOS Central Tower
function buildHub() {
  const g = new THREE.Group();
  const lime = makeEmissive(0xb8ff1a, 2.2);

  // Stepped plaza base
  addBox(g, 6.2, 0.35, 5.2, matConcrete, 0, 0.175, 0);
  addBox(g, 5.2, 0.35, 4.2, matObsidian, 0, 0.52, 0);

  // Twin monolithic architectural fins
  addBox(g, 1.15, 9.6, 2.2, matObsidian, -1.15, 5.4, -0.4);
  addBox(g, 1.15, 8.2, 2.2, matObsidian, 1.15, 4.7, -0.4);
  // Brushed steel facade ribs
  for (let y = 1.6; y <= 9.0; y += 1.4) {
    addBox(g, 1.24, 0.12, 2.3, matSteel, -1.15, y, -0.4);
    if (y <= 7.8) addBox(g, 1.24, 0.12, 2.3, matSteel, 1.15, y, -0.4);
  }

  // Illuminated central glass atrium bridge connecting the twin fins
  addBox(g, 1.2, 6.8, 1.6, matGlass, 0, 4.1, -0.4);
  addBox(g, 0.14, 9.8, 0.14, lime, 0, 5.6, 0.45);

  // Cantilevered observation skybridge
  addBox(g, 4.8, 0.55, 2.6, matWhite, 0, 5.8, 0.3);
  addBox(g, 4.85, 0.08, 2.66, lime, 0, 5.52, 0.3);

  // Rooftop spire & communication mast
  addCyl(g, 0.04, 0.12, 3.2, 12, matSteel, -1.15, 11.7, -0.4);
  addCyl(g, 0.09, 0.09, 0.25, 12, lime, -1.15, 13.3, -0.4);

  return g;
}

// 3. ZONE 01: Exhibition & Expo Hall (COEX-style Truss Skylight Pavilion)
function buildExhibition() {
  const g = new THREE.Group();
  const lime = makeEmissive(0xb8ff1a, 2.0);

  // Raised concrete gallery deck + entry stairs
  addBox(g, 9.0, 0.4, 6.2, matConcrete, 0, 0.2, 0);
  addBox(g, 4.2, 0.2, 0.8, matSteel, 0, 0.1, 3.4);

  // Curtain glass perimeter walls + steel mullions
  addBox(g, 8.0, 3.6, 5.0, matGlass, 0, 2.2, 0);
  for (let x = -4.0; x <= 4.0; x += 1.6) {
    addBox(g, 0.16, 3.8, 0.22, matSteel, x, 2.3, 2.52);
    addBox(g, 0.16, 3.8, 0.22, matSteel, x, 2.3, -2.52);
  }

  // Dramatic cantilevered sloped steel-truss roof canopy
  addBox(g, 9.6, 0.35, 6.8, matWhite, 0, 4.35, 0.1, -0.06, 0, 0);
  for (let x = -4.4; x <= 4.4; x += 1.46) {
    addBox(g, 0.12, 0.72, 6.6, matSteel, x, 4.8, 0.1, -0.06, 0, 0);
  }
  addBox(g, 9.65, 0.1, 0.12, lime, 0, 4.18, 3.5);

  // Grand illuminated exhibition portal frame
  addBox(g, 3.2, 0.22, 0.4, lime, 0, 3.1, 2.75);
  addBox(g, 0.22, 2.8, 0.4, matWhite, -1.5, 1.75, 2.75);
  addBox(g, 0.22, 2.8, 0.4, matWhite, 1.5, 1.75, 2.75);

  // Interior architectural expo booth islands
  addBox(g, 1.8, 1.2, 1.4, matWhite, -2.2, 1.0, 0);
  addBox(g, 1.8, 1.6, 1.4, matObsidian, 2.2, 1.2, -0.2);
  addCyl(g, 0.7, 0.9, 2.2, 6, matWhite, 0, 1.5, -0.4);
  addCyl(g, 0.72, 0.72, 0.1, 6, lime, 0, 2.65, -0.4);

  return g;
}

// 4. ZONE 02: Shipyard Dry Dock & Submarine Launch Ceremony
function buildCeremony() {
  const g = new THREE.Group();
  const cobalt = makeEmissive(0x4da3ff, 2.2);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0f2d68,
    emissive: 0x1647a6,
    emissiveIntensity: 0.75,
    roughness: 0.08,
    metalness: 0.65,
  });

  // Dry dock concrete walls & recessed glowing basin
  addBox(g, 9.6, 0.5, 5.4, matConcrete, 0, 0.25, 0);
  addBox(g, 8.4, 0.18, 3.4, waterMat, 0, 0.56, 0);
  addBox(g, 9.4, 0.5, 0.7, matObsidian, 0, 0.75, -2.1);
  addBox(g, 9.4, 0.5, 0.7, matObsidian, 0, 0.75, 2.1);
  // Ceremonial VIP podium deck on front wall
  addBox(g, 2.6, 0.4, 1.2, matWhite, 0, 1.15, 2.2);
  addBox(g, 2.65, 0.08, 0.1, cobalt, 0, 1.38, 2.8);

  // Detailed Submarine Hull (Capsule + Nose + Conning Tower + Diving Planes + Stern Fins)
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.86, 4.9, 12, 24), matObsidian);
  hull.rotation.z = Math.PI / 2;
  hull.position.set(0, 1.65, 0);
  g.add(hull);
  // Keel blocks
  [-2.0, 0, 2.0].forEach((kx) => addBox(g, 0.45, 0.85, 1.2, matSteel, kx, 0.95, 0));
  // Conning tower (Sail) + periscope masts
  addBox(g, 1.5, 1.15, 0.58, matSteel, 0.65, 2.65, 0);
  addBox(g, 0.4, 0.1, 1.6, matWhite, 0.75, 2.75, 0); // fairwater planes
  addCyl(g, 0.04, 0.05, 0.9, 8, matWhite, 0.85, 3.55, 0);
  addCyl(g, 0.03, 0.04, 0.65, 8, matSteel, 0.5, 3.45, 0);
  // Stern cruciform tail fins
  addBox(g, 0.55, 1.5, 0.1, matSteel, -2.9, 1.65, 0);
  addBox(g, 0.55, 0.1, 1.5, matSteel, -2.9, 1.65, 0);
  // Ceremonial hull accent line
  addBox(g, 5.4, 0.08, 1.78, cobalt, 0.1, 1.65, 0);

  // Monumental Shipyard Gantry Crane (Twin A-Frame Legs + Overhead Bridge + Trolley)
  [-4.1, 4.1].forEach((cx) => {
    addBox(g, 0.42, 7.6, 0.42, matWhite, cx, 4.2, -1.75, 0.08, 0, 0);
    addBox(g, 0.42, 7.6, 0.42, matWhite, cx, 4.2, 1.75, -0.08, 0, 0);
    addBox(g, 0.38, 0.35, 3.4, matSteel, cx, 5.6, 0);
    addBox(g, 0.38, 0.35, 4.0, matSteel, cx, 2.8, 0);
  });
  // Main crane overhead girder
  addBox(g, 10.2, 0.95, 1.15, matWhite, 0, 8.2, 0);
  addBox(g, 10.25, 0.12, 1.22, cobalt, 0, 7.75, 0);
  // Overhead hoist trolley + cables
  addBox(g, 1.4, 0.45, 1.4, matObsidian, 0.4, 8.85, 0);
  addCyl(g, 0.03, 0.03, 3.2, 8, matSteel, 0.2, 6.2, 0);
  addCyl(g, 0.03, 0.03, 3.2, 8, matSteel, 0.6, 6.2, 0);

  return g;
}

// 5. ZONE 03: Pop-Up Street (Ribbed Stacked Containers + Staircase + Rooftop Terrace)
function buildPopup() {
  const g = new THREE.Group();
  const coral = makeEmissive(0xff5c7a, 2.2);

  addBox(g, 8.4, 0.35, 6.0, matConcrete, 0, 0.175, 0);

  // Lower dark boutique shipping container with ribbed walls & storefront glass
  addBox(g, 5.8, 2.5, 2.8, matObsidian, -0.6, 1.6, 0.6);
  addBox(g, 3.8, 1.85, 0.12, matGlass, -0.6, 1.55, 2.02);
  addBox(g, 3.9, 0.1, 0.16, coral, -0.6, 2.52, 2.04);
  for (let x = -3.3; x <= 2.1; x += 0.45) {
    addBox(g, 0.08, 2.35, 2.88, matSteel, x, 1.6, 0.6);
  }

  // Cantilevered upper white container angled dynamically
  const upper = new THREE.Group();
  upper.position.set(0.8, 4.05, 0.1);
  upper.rotation.y = 0.24;
  addBox(upper, 5.4, 2.35, 2.6, matWhite, 0, 0, 0);
  addBox(upper, 4.4, 1.5, 0.12, matGlass, 0, 0, 1.32);
  addBox(upper, 5.5, 0.1, 2.7, coral, 0, 1.2, 0);
  addBox(upper, 5.5, 0.1, 2.7, coral, 0, -1.2, 0);
  g.add(upper);

  // Exterior industrial staircase ascending to rooftop deck
  for (let i = 0; i < 8; i++) {
    addBox(g, 1.1, 0.12, 0.32, matSteel, 3.1, 0.5 + i * 0.3, 1.9 - i * 0.28);
  }
  addBox(g, 0.08, 0.08, 2.9, coral, 3.65, 2.1, 0.9, 0.82, 0, 0);

  // Street neon sign pylon + floating pop-up display cube
  addBox(g, 0.42, 5.4, 0.42, matObsidian, -3.5, 3.05, 1.8);
  addBox(g, 0.48, 4.2, 0.1, coral, -3.5, 3.3, 2.04);

  return g;
}

// 6. ZONE 04: Corporate Convention Stage & Arena
function buildCorporate() {
  const g = new THREE.Group();
  const amber = makeEmissive(0xffb84d, 2.1);

  // Tiered amphitheater arena steps
  addBox(g, 9.0, 0.3, 6.6, matConcrete, 0, 0.15, 0);
  addBox(g, 7.6, 0.55, 4.2, matObsidian, 0, 0.58, -0.7);
  // Front tiered seating benches
  [1.4, 2.1, 2.8].forEach((z, idx) => {
    addBox(g, 6.4 + idx * 0.7, 0.22, 0.4, matSteel, 0, 0.42 + idx * 0.14, z);
  });

  // Grand curved stage arch truss + LED halo
  const archOuter = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.26, 12, 48, Math.PI),
    matWhite
  );
  archOuter.position.set(0, 0.85, -0.7);
  g.add(archOuter);

  const archGlow = new THREE.Mesh(
    new THREE.TorusGeometry(3.82, 0.075, 10, 48, Math.PI),
    amber
  );
  archGlow.position.set(0, 0.85, -0.5);
  g.add(archGlow);

  // Main stage LED backdrop screen + speaker line arrays
  addBox(g, 5.6, 2.9, 0.26, matObsidian, 0, 2.45, -1.9);
  addBox(g, 5.2, 2.5, 0.1, amber, 0, 2.45, -1.75);
  [-3.4, 3.4].forEach((sx) => {
    for (let i = 0; i < 4; i++) {
      addBox(g, 0.55, 0.28, 0.45, matSteel, sx, 3.6 - i * 0.34, -0.4, 0.12 * i, 0, 0);
    }
  });
  // Speaker podium
  addBox(g, 0.55, 0.95, 0.45, matWhite, 0, 1.32, 0.5);

  return g;
}

// 7. ZONE 05: Strategy & Proposal Architectural Studio
function buildStrategy() {
  const g = new THREE.Group();
  const cyan = makeEmissive(0x5ce1ff, 2.1);

  addBox(g, 7.6, 0.35, 7.6, matConcrete, 0, 0.175, 0);
  // Lower glass pavilion
  addBox(g, 5.6, 2.6, 5.6, matGlass, 0, 1.65, 0);
  // Architectural vertical louver fins around facade
  for (let i = -2.4; i <= 2.4; i += 0.8) {
    addBox(g, 0.1, 2.75, 0.38, matWhite, i, 1.72, 2.85);
    addBox(g, 0.1, 2.75, 0.38, matWhite, i, 1.72, -2.85);
  }
  // Cantilevered upper obsidian studio floor
  addBox(g, 6.8, 1.9, 4.4, matObsidian, 0.5, 4.0, -0.3);
  addBox(g, 6.86, 0.08, 4.46, cyan, 0.5, 3.05, -0.3);
  addBox(g, 6.86, 0.08, 4.46, cyan, 0.5, 4.95, -0.3);

  // Glowing interior architectural blueprint table + holographic core
  addBox(g, 2.8, 0.7, 1.8, matWhite, 0, 0.72, 0);
  addBox(g, 2.5, 0.08, 1.5, cyan, 0, 1.12, 0);
  addBox(g, 0.9, 1.2, 0.9, matGlass, 0, 1.75, 0);

  return g;
}

// 8. ZONE 06: Film & 3D Motion Virtual Production Studio
function buildFilm() {
  const g = new THREE.Group();
  const violet = makeEmissive(0xa970ff, 2.2);

  addBox(g, 8.8, 0.35, 6.8, matConcrete, 0, 0.175, 0);

  // Curved Virtual Production LED Volume Wall
  const wallOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 4.5, 4.4, 32, 1, true, Math.PI * 0.72, Math.PI * 0.56),
    matObsidian
  );
  wallOuter.position.set(0, 2.55, 0.6);
  g.add(wallOuter);

  const wallLED = new THREE.Mesh(
    new THREE.CylinderGeometry(4.32, 4.32, 4.0, 32, 1, true, Math.PI * 0.74, Math.PI * 0.52),
    violet
  );
  wallLED.material.side = THREE.DoubleSide;
  wallLED.position.set(0, 2.55, 0.6);
  g.add(wallLED);

  // Overhead studio lighting truss grid + suspended spotlights
  addBox(g, 7.6, 0.24, 0.24, matSteel, 0, 5.2, -1.2);
  addBox(g, 7.6, 0.24, 0.24, matSteel, 0, 5.2, 1.4);
  [-3.2, 0, 3.2].forEach((x) => {
    addBox(g, 0.24, 5.0, 0.24, matSteel, x, 2.75, 1.4);
    addCyl(g, 0.18, 0.28, 0.42, 12, matWhite, x * 0.6, 4.85, 0.2, 0.4, 0, 0);
  });

  // Curved camera dolly track + detailed Cinema Jib Camera Rig
  addBox(g, 5.4, 0.12, 0.75, matSteel, 0, 0.42, 1.9);
  addBox(g, 1.15, 0.28, 0.95, matObsidian, 0.6, 0.65, 1.9);
  addCyl(g, 0.14, 0.26, 1.25, 12, matWhite, 0.6, 1.38, 1.9);
  // Cinema camera body + matte box + top handle + film reel magazine
  addBox(g, 0.72, 0.58, 0.92, matObsidian, 0.6, 2.2, 1.9);
  addCyl(g, 0.22, 0.28, 0.52, 16, matSteel, 0.6, 2.2, 1.25, Math.PI / 2, 0, 0);
  addCyl(g, 0.18, 0.18, 0.08, 16, violet, 0.6, 2.2, 0.98, Math.PI / 2, 0, 0);
  addCyl(g, 0.26, 0.26, 0.18, 18, matWhite, 0.6, 2.68, 2.15, 0, 0, Math.PI / 2);

  return g;
}

const BUILDERS = {
  drone: buildDrone,
  hub: buildHub,
  exhibition: buildExhibition,
  ceremony: buildCeremony,
  popup: buildPopup,
  corporate: buildCorporate,
  strategy: buildStrategy,
  film: buildFilm,
};

async function exportAll() {
  const exporter = new GLTFExporter();
  for (const [name, fn] of Object.entries(BUILDERS)) {
    const group = fn();
    group.name = `argos_${name}`;
    const glb = await new Promise((resolve, reject) => {
      exporter.parse(group, resolve, reject, { binary: true });
    });
    const outPath = path.join(OUT_DIR, `${name}.glb`);
    fs.writeFileSync(outPath, Buffer.from(glb));
    const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`✓ Generated public/models/${name}.glb (${kb} KB)`);
  }
}

exportAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
