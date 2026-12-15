import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BlendFunction,
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import gsap from 'gsap';
import { ZONES, ZoneConfig, ZoneId } from '../data/argosData';
import { MODEL_MANIFEST, ModelSlotId } from '../data/modelManifest';
import { loadGLBSlot } from '../utils/glbLoader';

export interface DroneTelemetry {
  x: number;
  z: number;
  heading: number;
  speed: number;
  boosting: boolean;
}

export interface SlotStatus {
  status: 'loading' | 'loaded' | 'error';
  source: string;
}

export interface CustomModelSwap {
  slotId: ModelSlotId;
  objectUrl: string;
  fileName: string;
  nonce: number;
}

interface ArgosWorld3DProps {
  activeZone: ZoneId | null;
  flyToRequest: { zoneId: ZoneId; autoEnter: boolean; nonce: number } | null;
  customModelSwap: CustomModelSwap | null;
  paused: boolean;
  onEnterZone: (zoneId: ZoneId) => void;
  onNearbyZoneChange: (zoneId: ZoneId | null) => void;
  onTelemetry: (telemetry: DroneTelemetry) => void;
  onSlotStatusChange: (slotId: ModelSlotId, info: SlotStatus) => void;
  onUserInteracted: () => void;
  onReady: () => void;
}

/** Procedural lit skyscraper facade texture (0 KB network) */
function createSkyscraperTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18263b';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#101827';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  for (let y = 12; y < 500; y += 16) {
    const floorLitProb = Math.random() > 0.35 ? 0.42 : 0.08;
    for (let x = 8; x < 248; x += 16) {
      if (Math.random() < floorLitProb) {
        const r = Math.random();
        if (r < 0.7) ctx.fillStyle = `rgba(185, 215, 255, ${0.2 + Math.random() * 0.45})`;
        else if (r < 0.92) ctx.fillStyle = `rgba(255, 198, 130, ${0.22 + Math.random() * 0.38})`;
        else ctx.fillStyle = `rgba(184, 255, 26, ${0.28 + Math.random() * 0.45})`;
        ctx.fillRect(x, y, 9, 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** High-DPI editorial architectural LED billboard texture */
function createBillboardTexture(zone: ZoneConfig): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 420;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#05070b';
  ctx.fillRect(0, 0, 768, 420);

  const grad = ctx.createRadialGradient(140, 80, 10, 140, 80, 460);
  grad.addColorStop(0, zone.color + '40');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 420);

  ctx.strokeStyle = zone.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 732, 384);

  ctx.fillStyle = zone.color;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(`${zone.code}  //  ${zone.architectureTag}`, 46, 68);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(46, 88, 676, 1.5);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 128px "Bebas Neue", sans-serif';
  ctx.fillText(zone.billboardLines[0], 44, 220);

  ctx.fillStyle = zone.color;
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(zone.billboardLines[1], 46, 278);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '700 40px "Pretendard Variable", Pretendard, sans-serif';
  ctx.fillText(zone.titleKo, 46, 348);

  ctx.fillStyle = zone.color;
  ctx.fillRect(674, 336, 48, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Animated LED scanline + micro-shimmer shader for billboards */
function createBillboardMaterial(texture: THREE.CanvasTexture, accentHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uAccent: { value: new THREE.Color(accentHex) },
      uHighlight: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform vec3 uAccent;
      uniform float uHighlight;
      varying vec2 vUv;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float scan = 0.94 + 0.06 * sin(vUv.y * 250.0 + uTime * 3.0);
        float sweep = smoothstep(0.0, 0.07, abs(fract(vUv.y - uTime * 0.12) - 0.5));
        float sheen = (1.0 - sweep) * 0.16;
        vec3 col = tex.rgb * scan * (1.12 + uHighlight * 0.42) + uAccent * sheen;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** Custom GLSL wet reflective nocturnal concrete floor */
function createWetFloorMaterial(): THREE.ShaderMaterial {
  const zonePositions = ZONES.map((z) => new THREE.Vector2(z.position[0], z.position[1]));
  const zoneColors = ZONES.map((z) => new THREE.Color(z.color));

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDronePos: { value: new THREE.Vector2(0, 14.5) },
      uZonePos: { value: zonePositions },
      uZoneCol: { value: zoneColors },
      uFogColor: { value: new THREE.Color(0x05060a) },
      uFogDensity: { value: 0.0108 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uDronePos;
      uniform vec2 uZonePos[7];
      uniform vec3 uZoneCol[7];
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float distFromCenter = length(p);

        float puddle = noise(p * 0.13) * 0.6 + noise(p * 0.42 + 2.1) * 0.3 + noise(p * 1.4) * 0.1;
        float wetness = smoothstep(0.35, 0.72, puddle);

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);

        vec3 col = mix(vec3(0.022, 0.026, 0.035), vec3(0.052, 0.062, 0.084), wetness);
        col += vec3(0.03, 0.045, 0.075) * fresnel * wetness;

        vec2 g1 = abs(fract(p / 6.0 - 0.5) - 0.5) / fwidth(p / 6.0);
        float line1 = 1.0 - min(min(g1.x, g1.y), 1.0);
        col += vec3(0.07, 0.09, 0.12) * line1 * 0.34 * smoothstep(74.0, 18.0, distFromCenter);

        float r1 = smoothstep(0.14, 0.0, abs(distFromCenter - 11.5));
        float r2 = smoothstep(0.16, 0.0, abs(distFromCenter - 34.0));
        col += vec3(0.72, 1.0, 0.1) * r1 * 0.28;
        col += vec3(0.24, 0.36, 0.54) * r2 * 0.34;

        for (int i = 0; i < 7; i++) {
          float d = length(p - uZonePos[i]);
          float pool = exp(-d * 0.09) * (0.32 + wetness * 0.95) * (1.0 + fresnel * 0.8);
          float ripple = 0.93 + 0.07 * sin(d * 1.5 - uTime * 1.5);
          col += uZoneCol[i] * pool * 0.28 * ripple;
        }

        float droneDist = length(p - uDronePos);
        float dronePool = exp(-droneDist * 0.4) * (0.55 + wetness * 0.85);
        col += vec3(0.72, 1.0, 0.1) * dronePool * 0.48;

        float camDist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(camDist * uFogDensity, 2.0));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function addCrispEdges(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  color: number,
  x = 0,
  y = 0,
  z = 0,
  opacity = 0.55
) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const line = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  line.position.set(x, y, z);
  parent.add(line);
  return line;
}

function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m?.dispose());
    }
  });
}

export const ArgosWorld3D: React.FC<ArgosWorld3DProps> = ({
  activeZone,
  flyToRequest,
  customModelSwap,
  paused,
  onEnterZone,
  onNearbyZoneChange,
  onTelemetry,
  onSlotStatusChange,
  onUserInteracted,
  onReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const activeZoneRef = useRef<ZoneId | null>(activeZone);
  const pausedRef = useRef<boolean>(paused);
  const onEnterZoneRef = useRef(onEnterZone);
  const onNearbyZoneChangeRef = useRef(onNearbyZoneChange);
  const onTelemetryRef = useRef(onTelemetry);
  const onSlotStatusChangeRef = useRef(onSlotStatusChange);
  const onUserInteractedRef = useRef(onUserInteracted);
  const autopilotRef = useRef<{
    targetX: number;
    targetZ: number;
    enterZoneId: ZoneId | null;
  } | null>(null);

  // Imperative GLB mount function exposed to customModelSwap effect
  const mountSlotFnRef = useRef<
    ((slotId: ModelSlotId, overrideUrl?: string, sourceName?: string) => Promise<void>) | null
  >(null);

  // GSAP-driven camera choreography state
  const zoneFocusBlendRef = useRef({ weight: 0 });
  const focusPosRef = useRef(new THREE.Vector3(0, 6, 14));
  const focusLookRef = useRef(new THREE.Vector3(0, 4.5, 0));

  useEffect(() => {
    activeZoneRef.current = activeZone;
    if (activeZone) {
      const z = ZONES.find((item) => item.id === activeZone);
      if (z) {
        gsap.to(focusPosRef.current, {
          x: z.position[0] + z.cameraOffset[0],
          y: z.cameraOffset[1],
          z: z.position[1] + z.cameraOffset[2],
          duration: 1.25,
          ease: 'power3.inOut',
          overwrite: true,
        });
        gsap.to(focusLookRef.current, {
          x: z.position[0] + 2.2,
          y: 4.8,
          z: z.position[1],
          duration: 1.25,
          ease: 'power3.inOut',
          overwrite: true,
        });
        gsap.to(zoneFocusBlendRef.current, {
          weight: 1,
          duration: 1.15,
          ease: 'power3.inOut',
          overwrite: true,
        });
      }
    } else {
      gsap.to(zoneFocusBlendRef.current, {
        weight: 0,
        duration: 0.95,
        ease: 'power3.out',
        overwrite: true,
      });
    }
  }, [activeZone]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    onEnterZoneRef.current = onEnterZone;
    onNearbyZoneChangeRef.current = onNearbyZoneChange;
    onTelemetryRef.current = onTelemetry;
    onSlotStatusChangeRef.current = onSlotStatusChange;
    onUserInteractedRef.current = onUserInteracted;
  }, [onEnterZone, onNearbyZoneChange, onTelemetry, onSlotStatusChange, onUserInteracted]);

  useEffect(() => {
    if (!flyToRequest) return;
    const zone = ZONES.find((z) => z.id === flyToRequest.zoneId);
    if (!zone) return;
    autopilotRef.current = {
      targetX: zone.position[0] + zone.approachOffset[0],
      targetZ: zone.position[1] + zone.approachOffset[1],
      enterZoneId: flyToRequest.autoEnter ? zone.id : null,
    };
  }, [flyToRequest]);

  // Live .glb runtime swap when user drops/picks a local .glb file in the Tester!
  useEffect(() => {
    if (!customModelSwap || !mountSlotFnRef.current) return;
    mountSlotFnRef.current(
      customModelSwap.slotId,
      customModelSwap.objectUrl,
      customModelSwap.fileName
    );
    if (customModelSwap.slotId !== 'drone') {
      const zone = ZONES.find((z) => z.id === customModelSwap.slotId);
      if (zone) {
        autopilotRef.current = {
          targetX: zone.position[0] + zone.approachOffset[0],
          targetZ: zone.position[1] + zone.approachOffset[1],
          enterZoneId: null,
        };
      }
    }
  }, [customModelSwap]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Renderer + Physical IBL Environment
    const renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
      stencil: false,
      depth: false,
    });
    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05060a);
    scene.fog = new THREE.FogExp2(0x05060a, 0.0108);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.5,
      260
    );

    // 2. pmndrs/postprocessing Filmic Pipeline (Mipmap Bloom + Chromatic Aberration + Grain + Vignette + AgX)
    const composer = new EffectComposer(renderer, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: 4,
    });
    composer.addPass(new RenderPass(scene, camera));

    const bloomEffect = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.72,
      luminanceSmoothing: 0.28,
      intensity: 0.88,
      radius: 0.68,
    });

    const chromaticAberration = new ChromaticAberrationEffect({
      offset: new THREE.Vector2(0, 0),
      radialModulation: true,
      modulationOffset: 0.32,
    });

    const noiseEffect = new NoiseEffect({
      premultiply: true,
      blendFunction: BlendFunction.SOFT_LIGHT,
    });
    noiseEffect.blendMode.opacity.value = 0.045;

    const vignetteEffect = new VignetteEffect({
      eskil: false,
      offset: 0.22,
      darkness: 0.64,
    });

    const toneMappingEffect = new ToneMappingEffect({
      mode: ToneMappingMode.AGX,
    });

    composer.addPass(
      new EffectPass(
        camera,
        bloomEffect,
        chromaticAberration,
        noiseEffect,
        vignetteEffect,
        toneMappingEffect
      )
    );

    // 3. Atmospheric Nocturnal Lighting
    scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x090b12, 0.72));

    const keyLight = new THREE.DirectionalLight(0xe4eeff, 1.3);
    keyLight.position.set(36, 56, 26);
    scene.add(keyLight);

    const backRim = new THREE.DirectionalLight(0x3b82f6, 0.8);
    backRim.position.set(-42, 24, -36);
    scene.add(backRim);

    // 4. Wet Reflective Asphalt Floor
    const wetFloorMat = createWetFloorMaterial();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(132, 72), wetFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.name = 'ground';
    scene.add(floor);

    // Three concentric streets. Batch the glass, structural trim and lights separately.
    const towerTex = createSkyscraperTexture();
    towerTex.anisotropy = 4;
    const glass = new THREE.MeshStandardMaterial({
      map: towerTex, emissiveMap: towerTex, emissive: 0x75839a,
      roughness: 0.48, metalness: 0.32,
    });
    // Keep window spacing constant across different tower widths and heights.
    glass.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
        #include <uv_vertex>
        vec2 span = vec2(length(instanceMatrix[abs(normal.x) > 0.5 ? 2 : 0].xyz),
                         length(instanceMatrix[1].xyz));
        vMapUv = uv * span / vec2(10., 22.) + fract(instanceMatrix[3].xz);
        vEmissiveMapUv = vMapUv;
      `);
    };
    const materials = [glass, new THREE.MeshStandardMaterial({
      roughness: 0.55, metalness: 0.48,
    }), new THREE.MeshBasicMaterial()];
    const batches: { matrix: THREE.Matrix4; color: THREE.Color }[][] = [[], [], []];
    const dummy = new THREE.Object3D();
    const beaconPositions: THREE.Vector3[] = [];
    let seed = 810;
    const random = () => THREE.MathUtils.seededRandom(++seed);
    [32, 48, 64].forEach((count, ring) => {
      for (let i = 0; i < count; i++) {
        const angle = (i + ring * 0.37) * Math.PI * 2 / count;
        const dist = 55 + ring * 21 + random() * 6;
        const x = Math.cos(angle) * dist, z = Math.sin(angle) * dist;
        const yaw = -angle + (i % 2 ? 0.46 : -0.55);
        const w = 4 + random() * 3, d = 4 + random() * 3;
        const h = 6 + ring * 10 + random() * (13 + ring * 10);
        const box = (batch: number, color: number, y: number, width: number,
                     height: number, depth: number, dx = 0, dz = 0) => {
          dummy.position.set(x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y,
                             z - dx * Math.sin(yaw) + dz * Math.cos(yaw));
          dummy.rotation.y = yaw;
          dummy.scale.set(width, height, depth);
          dummy.updateMatrix();
          batches[batch].push({ matrix: dummy.matrix.clone(), color: new THREE.Color(color) });
        };
        const tint = [0xb4d4ff, 0x819bb8, 0xd4e1ff][i % 3];
        const steel = 0x293b55;
        const led = [0x69baff, 0x9784ff, 0x89ceff, 0xb8ff45][i % 4];
        box(0, tint, h / 2, w, h, d);
        box(1, steel, h, w + .25, .35, d + .25);
        const top = h * (.1 + random() * .31);
        box(0, tint, h + top / 2, w * .68, top, d * .7);
        box(1, steel, h + top, w * .71, .3, d * .73);
        if (i % 3 === 0) box(2, led, h - .23, w + .12, .12, d + .12);
        if (ring < 2) {
          for (let y = 1; y < h - .5; y += 3.6)
            box(1, steel, y, w + .38, .22, d + .38);
          for (const side of [-1, 1]) {
            box(1, steel, h / 2, .48, h, .48, -w / 2, side * d / 2);
          }
          if (i % 4 === 1) box(2, led, h * .65, .09, h * .64, .13, -w / 2 - .25, d / 2);
        }
        if (h > 30 && i % 3 === 0) {
          box(1, steel, h + top + 1, .15, 2, .15);
          beaconPositions.push(new THREE.Vector3(x, h + top + 2, z));
        }
      }
    });
    const skyline = batches.map((parts, index) => {
      const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), materials[index], parts.length);
      parts.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color);
      });
      scene.add(mesh);
      return mesh;
    });

    const strobeGeo = new THREE.SphereGeometry(0.26, 6, 6);
    const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
    const strobes = beaconPositions.map((pos) => {
      const m = new THREE.Mesh(strobeGeo, strobeMat);
      m.position.copy(pos);
      scene.add(m);
      return m;
    });

    // 6. Living Orbital City Light Streams + Rain
    // Project the orbital tangent into view space so the beam stays round even head-on.
    const beamMaterial = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 tint;
        varying vec2 point;
        varying float span;
        void main() {
          vec4 head = modelViewMatrix * instanceMatrix[3];
          vec3 axis = mat3(modelViewMatrix) * instanceMatrix[2].xyz;
          vec2 projected = axis.xy - head.xy * axis.z / min(head.z, -0.1);
          span = length(projected);
          vec2 dir = span > 0.0001 ? projected / span : vec2(1., 0.);
          point = vec2(mix(-span - 1., 1., uv.x), uv.y * 2. - 1.);
          head.xy += dir * point.x + vec2(-dir.y, dir.x) * point.y;
          tint = instanceColor;
          gl_Position = projectionMatrix * head;
        }
      `,
      fragmentShader: `
        varying vec3 tint;
        varying vec2 point;
        varying float span;
        void main() {
          float r = length(vec2(point.x - clamp(point.x, -span, 0.), point.y));
          float fade = smoothstep(-span - 0.05, 0., point.x);
          float core = 1. - smoothstep(0.025, 0.095, r);
          float glow = 1.6 * exp(-12. * r) + 0.38 * exp(-4.5 * r);
          float flare = exp(-6. * length(point));
          vec3 light = tint * (glow + 2. * core) * fade
                     + vec3(1.4 * core * fade * fade) + (tint * 4. + 1.) * flare;
          gl_FragColor = vec4(light * (1. - smoothstep(0.75, 1., r)), 1.);
        }
      `,
    });
    const beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(), beamMaterial, 42);
    beams.frustumCulled = false;
    beams.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const colors = [0xb8ff1a, 0x15bbff, 0xff2869, 0x965aff, 0xff931a];
    const trafficStreaks = Array.from({ length: beams.count }, (_, i) => {
      beams.setColorAt(i, new THREE.Color(colors[i % colors.length]));
      return {
        radius: 43 + (i % 4) * 5.2,
        angle: Math.random() * Math.PI * 2,
        speed: (i % 2 === 0 ? 1 : -1) * (0.12 + Math.random() * 0.16),
        y: 3.5 + (i % 5) * 4.2,
      };
    });
    scene.add(beams);

    const rainCount = 340;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 110;
      rainPositions[i * 3 + 1] = Math.random() * 34;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    scene.add(
      new THREE.Points(
        rainGeo,
        new THREE.PointsMaterial({ color: 0xa6c4ee, size: 0.14, transparent: true, opacity: 0.3 })
      )
    );

    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e1118,
      roughness: 0.26,
      metalness: 0.78,
      clearcoat: 0.45,
    });
    const brushedSteel = new THREE.MeshStandardMaterial({
      color: 0x2c3342,
      roughness: 0.24,
      metalness: 0.9,
    });

    // Dynamic registries for raycasting, animations, and live GLB slot swapping
    const staticClickables: THREE.Object3D[] = [];
    const slotClickables = new Map<ModelSlotId, THREE.Object3D[]>();
    const slotContainers = new Map<ModelSlotId, THREE.Group>();
    const slotMixers = new Map<ModelSlotId, THREE.AnimationMixer>();
    const billboardMaterials = new Map<ZoneId, THREE.ShaderMaterial>();
    const portalBeacons = new Map<ZoneId, THREE.Mesh>();

    const getAllClickables = () => {
      const list = [...staticClickables];
      slotClickables.forEach((arr) => list.push(...arr));
      return list;
    };

    // 7. Build Zone Plinths, Billboards, and Empty GLB Model Slots (for HUB + 6 Districts)
    ZONES.forEach((zone) => {
      const colorNum = new THREE.Color(zone.color).getHex();
      const group = new THREE.Group();
      group.position.set(zone.position[0], 0, zone.position[1]);
      group.userData.zoneId = zone.id;
      scene.add(group);

      // Glowing radial boulevard spine
      if (zone.id !== 'hub') {
        const dx = zone.position[0];
        const dz = zone.position[1];
        const dist = Math.hypot(dx, dz);
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(0.12, dist - 14),
          new THREE.MeshBasicMaterial({ color: colorNum, transparent: true, opacity: 0.55 })
        );
        strip.rotation.x = -Math.PI / 2;
        strip.rotation.z = Math.atan2(dx, dz);
        strip.position.set(dx * 0.5, 0.03, dz * 0.5);
        scene.add(strip);
      }

      // Brutalist Plinth
      const baseW = zone.id === 'hub' ? 8.4 : 11.0;
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(baseW, 0.42, baseW * 0.85),
        obsidianMat
      );
      plinth.position.y = 0.21;
      plinth.userData.zoneId = zone.id;
      group.add(plinth);
      staticClickables.push(plinth);
      addCrispEdges(group, baseW + 0.06, 0.44, baseW * 0.85 + 0.06, colorNum, 0, 0.22, 0, 0.65);

      // Floor Portal Pad
      const portalPad = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.28, 40),
        new THREE.MeshBasicMaterial({
          color: colorNum,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      portalPad.rotation.x = -Math.PI / 2;
      portalPad.position.set(zone.approachOffset[0], 0.05, zone.approachOffset[1]);
      portalPad.userData.zoneId = zone.id;
      group.add(portalPad);
      portalBeacons.set(zone.id, portalPad);
      staticClickables.push(portalPad);

      // District Point Light
      const pLight = new THREE.PointLight(colorNum, zone.id === 'hub' ? 28 : 22, 28, 1.6);
      pLight.position.set(0, 7.5, 0);
      group.add(pLight);

      // In-World Architectural LED Billboard (behind the .glb building facing plaza!)
      const bbTex = createBillboardTexture(zone);
      const bbMat = createBillboardMaterial(bbTex, zone.color);
      billboardMaterials.set(zone.id, bbMat);

      const bbWidth = zone.id === 'hub' ? 6.8 : 7.8;
      const bbHeight = bbWidth * (420 / 768);
      const bbGroup = new THREE.Group();
      // Align billboard & building container +Z directly toward the circular drone arrival pad
      const faceAngle = Math.atan2(zone.approachOffset[0], zone.approachOffset[1]);
      bbGroup.rotation.y = faceAngle;
      group.add(bbGroup);

      const bbY = zone.id === 'hub' ? 9.6 : 9.4;
      const bbZ = -3.4;
      const bbFrame = new THREE.Mesh(
        new THREE.BoxGeometry(bbWidth + 0.35, bbHeight + 0.35, 0.36),
        brushedSteel
      );
      bbFrame.position.set(0, bbY, bbZ);
      bbFrame.userData.zoneId = zone.id;
      bbGroup.add(bbFrame);
      staticClickables.push(bbFrame);

      const bbScreen = new THREE.Mesh(new THREE.PlaneGeometry(bbWidth, bbHeight), bbMat);
      bbScreen.position.set(0, bbY, bbZ + 0.2);
      bbScreen.userData.zoneId = zone.id;
      bbGroup.add(bbScreen);
      staticClickables.push(bbScreen);

      const pylonL = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, bbY - bbHeight * 0.4, 0.24),
        brushedSteel
      );
      pylonL.position.set(-bbWidth * 0.38, (bbY - bbHeight * 0.4) * 0.5, bbZ);
      const pylonR = pylonL.clone();
      pylonR.position.x = bbWidth * 0.38;
      bbGroup.add(pylonL, pylonR);

      // Dedicated GLB Building Slot mounted on this zone's plinth (rotated to face center!)
      const modelContainer = new THREE.Group();
      modelContainer.rotation.y = faceAngle;
      group.add(modelContainer);
      slotContainers.set(zone.id, modelContainer);
    });

    // 8. Hero Character: Drone Rig + Dedicated GLB Drone Slot + Ion Wake
    const drone = new THREE.Group();
    drone.position.set(0, 2.1, 14.5);
    scene.add(drone);

    const droneModelSlot = new THREE.Group();
    drone.add(droneModelSlot);
    slotContainers.set('drone', droneModelSlot);

    const droneSpot = new THREE.PointLight(0xb8ff1a, 11, 14, 2);
    droneSpot.position.set(0, -0.45, 0);
    drone.add(droneSpot);

    const trailCount = 24;
    const trailMeshes: THREE.Mesh[] = [];
    const trailGeo = new THREE.SphereGeometry(0.08, 6, 6);
    for (let i = 0; i < trailCount; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: 0xb8ff1a,
          transparent: true,
          opacity: (1 - i / trailCount) * 0.55,
        })
      );
      m.position.copy(drone.position);
      scene.add(m);
      trailMeshes.push(m);
    }

    const waypoint = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.56, 32),
      new THREE.MeshBasicMaterial({
        color: 0xb8ff1a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      })
    );
    waypoint.rotation.x = -Math.PI / 2;
    waypoint.position.y = 0.06;
    scene.add(waypoint);

    // 9. Async GLB Loader & Live Slot Swapper
    let isDisposed = false;

    const mountGLBIntoSlot = async (
      slotId: ModelSlotId,
      overrideUrl?: string,
      sourceName?: string
    ) => {
      const containerGroup = slotContainers.get(slotId);
      if (!containerGroup) return;
      const config = MODEL_MANIFEST[slotId];
      const displaySource = sourceName || config.url;

      onSlotStatusChangeRef.current(slotId, { status: 'loading', source: displaySource });

      try {
        const result = await loadGLBSlot(
          config,
          slotId === 'drone' ? undefined : (slotId as ZoneId),
          overrideUrl
        );
        if (isDisposed) {
          disposeObject3D(result.group);
          return;
        }

        // Clear existing model in slot
        while (containerGroup.children.length > 0) {
          const old = containerGroup.children[0];
          containerGroup.remove(old);
          disposeObject3D(old);
        }
        slotMixers.delete(slotId);

        // Mount new GLB with smooth GSAP scale pop-in!
        result.group.scale.setScalar(0.01);
        containerGroup.add(result.group);
        gsap.to(result.group.scale, {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.7,
          ease: 'back.out(1.25)',
        });

        if (slotId !== 'drone') {
          slotClickables.set(slotId, result.meshes);
        }
        if (result.mixer) {
          slotMixers.set(slotId, result.mixer);
        }

        onSlotStatusChangeRef.current(slotId, { status: 'loaded', source: displaySource });
      } catch (err) {
        console.error(`[ARGOS GLB] Failed to load slot "${slotId}":`, err);
        onSlotStatusChangeRef.current(slotId, { status: 'error', source: displaySource });
      }
    };

    mountSlotFnRef.current = mountGLBIntoSlot;

    // Kick off parallel non-blocking loads for Drone + HUB + all 6 Zone Buildings!
    (Object.keys(MODEL_MANIFEST) as ModelSlotId[]).forEach((slotId) => {
      mountGLBIntoSlot(slotId);
    });

    // 10. GSAP Intro Camera Sweep
    const introState = { offsetY: 32, offsetZ: 36, offsetX: 16, bloomBoost: 1.35 };
    const introTween = gsap.to(introState, {
      offsetY: 0,
      offsetZ: 0,
      offsetX: 0,
      bloomBoost: 0.6,
      duration: 2.2,
      ease: 'expo.out',
    });

    // 11. Input, Click-to-Move, and Drag-to-Orbit Camera
    const keys: Record<string, boolean> = {};
    let hoveredZone: ZoneId | null = null;
    let lastNearby: ZoneId | null = null;
    let mouseNdcX = 0;
    let mouseNdcY = 0;
    let orbitYaw = 0;
    let orbitYawTarget = 0;
    let orbitPitch = 0;
    let orbitPitchTarget = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = 0;
    let hasInteracted = false;

    const markInteracted = () => {
      if (!hasInteracted) {
        hasInteracted = true;
        onUserInteractedRef.current();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || activeZoneRef.current) return;
      const k = e.key.toLowerCase();
      keys[k] = true;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        autopilotRef.current = null;
        markInteracted();
      }
      if ((k === 'e' || k === 'enter' || k === ' ') && lastNearby) {
        e.preventDefault();
        onEnterZoneRef.current(lastNearby);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key.toLowerCase()] = false;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      mouseNdcX = pointer.x;
      mouseNdcY = pointer.y;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (pausedRef.current || activeZoneRef.current || e.button !== 0) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMoved = 0;
      updatePointer(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      if (pausedRef.current || activeZoneRef.current) return;

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved += Math.hypot(dx, dy);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        if (dragMoved > 6) {
          markInteracted();
          orbitYawTarget -= dx * 0.0055;
          orbitPitchTarget = THREE.MathUtils.clamp(orbitPitchTarget + dy * 0.0035, -0.25, 0.42);
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(getAllClickables(), false);
      hoveredZone = (hits[0]?.object.userData.zoneId as ZoneId | undefined) ?? null;
      renderer.domElement.style.cursor = hoveredZone ? 'pointer' : 'crosshair';
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (pausedRef.current || activeZoneRef.current) return;

      if (dragMoved < 8) {
        markInteracted();
        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);

        const zoneHits = raycaster.intersectObjects(getAllClickables(), false);
        if (zoneHits.length > 0) {
          const zId = zoneHits[0].object.userData.zoneId as ZoneId;
          const zone = ZONES.find((z) => z.id === zId);
          if (zone) {
            const tx = zone.position[0] + zone.approachOffset[0];
            const tz = zone.position[1] + zone.approachOffset[1];
            if (Math.hypot(drone.position.x - tx, drone.position.z - tz) < 4.5) {
              onEnterZoneRef.current(zone.id);
            } else {
              autopilotRef.current = { targetX: tx, targetZ: tz, enterZoneId: zone.id };
              waypoint.position.set(tx, 0.06, tz);
              (waypoint.material as THREE.MeshBasicMaterial).opacity = 0.85;
            }
            return;
          }
        }

        const groundHits = raycaster.intersectObject(floor, false);
        if (groundHits.length > 0) {
          const pt = groundHits[0].point;
          const r = Math.min(Math.hypot(pt.x, pt.z), 44);
          const a = Math.atan2(pt.z, pt.x);
          const tx = Math.cos(a) * r;
          const tz = Math.sin(a) * r;
          autopilotRef.current = { targetX: tx, targetZ: tz, enterZoneId: null };
          waypoint.position.set(tx, 0.06, tz);
          (waypoint.material as THREE.MeshBasicMaterial).opacity = 0.85;
        }
      }
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // 12. Render Loop
    const clock = new THREE.Clock();
    const vel = new THREE.Vector2(0, 0);
    const chasePos = new THREE.Vector3();
    const chaseLook = new THREE.Vector3();
    const finalCamPos = new THREE.Vector3();
    const finalLook = new THREE.Vector3();
    let droneHeading = 0;
    let prevHeading = 0;
    let rollAngle = 0;
    let lastTelemetry = 0;
    let rafId = 0;

    onReady();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // Update any embedded glTF animations
      slotMixers.forEach((mixer) => mixer.update(dt));

      wetFloorMat.uniforms.uTime.value = t;
      wetFloorMat.uniforms.uDronePos.value.set(drone.position.x, drone.position.z);
      bloomEffect.intensity = introState.bloomBoost;

      billboardMaterials.forEach((mat, zId) => {
        mat.uniforms.uTime.value = t;
        const targetHl = hoveredZone === zId || activeZoneRef.current === zId ? 1.0 : 0.0;
        mat.uniforms.uHighlight.value = THREE.MathUtils.lerp(
          mat.uniforms.uHighlight.value,
          targetHl,
          dt * 5
        );
      });

      strobes.forEach((s, idx) => {
        s.visible = Math.sin(t * 2.4 + idx * 1.7) > 0.35;
      });

      trafficStreaks.forEach((ts, i) => {
        ts.angle += ts.speed * dt;
        dummy.position.set(Math.cos(ts.angle) * ts.radius, ts.y, Math.sin(ts.angle) * ts.radius);
        dummy.rotation.y = -ts.angle + (ts.speed < 0 ? Math.PI : 0);
        dummy.scale.set(1, 1, 3 + Math.abs(ts.speed) * 15);
        dummy.updateMatrix();
        beams.setMatrixAt(i, dummy.matrix);
      });
      beams.instanceMatrix.needsUpdate = true;

      const rArr = rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        rArr[i * 3 + 1] -= dt * 7.5;
        if (rArr[i * 3 + 1] < 0) rArr[i * 3 + 1] = 34;
      }
      rainGeo.attributes.position.needsUpdate = true;

      // Drone flight relative to camera orbit yaw
      const canControl = !pausedRef.current && !activeZoneRef.current;
      const boosting = canControl && Boolean(keys['shift']);
      let inputX = 0;
      let inputZ = 0;

      if (canControl) {
        if (keys['w'] || keys['arrowup']) inputZ -= 1;
        if (keys['s'] || keys['arrowdown']) inputZ += 1;
        if (keys['a'] || keys['arrowleft']) inputX -= 1;
        if (keys['d'] || keys['arrowright']) inputX += 1;
      }

      let ax = 0;
      let az = 0;
      if (inputX !== 0 || inputZ !== 0) {
        const len = Math.hypot(inputX, inputZ);
        inputX /= len;
        inputZ /= len;
        const cosY = Math.cos(orbitYaw);
        const sinY = Math.sin(orbitYaw);
        ax = inputX * cosY + inputZ * sinY;
        az = -inputX * sinY + inputZ * cosY;
      } else if (canControl && autopilotRef.current) {
        const dx = autopilotRef.current.targetX - drone.position.x;
        const dz = autopilotRef.current.targetZ - drone.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          const enterId = autopilotRef.current.enterZoneId;
          autopilotRef.current = null;
          if (enterId) onEnterZoneRef.current(enterId);
        } else {
          const ease = Math.min(1, dist / 5.5);
          ax = (dx / dist) * ease;
          az = (dz / dist) * ease;
        }
      }

      const topSpeed = boosting ? 25.5 : 17;
      vel.x += (ax * topSpeed - vel.x) * Math.min(1, dt * 5.2);
      vel.y += (az * topSpeed - vel.y) * Math.min(1, dt * 5.2);

      drone.position.x += vel.x * dt;
      drone.position.z += vel.y * dt;

      const rDist = Math.hypot(drone.position.x, drone.position.z);
      if (rDist > 45) {
        drone.position.x = (drone.position.x / rDist) * 45;
        drone.position.z = (drone.position.z / rDist) * 45;
      }

      const speed = vel.length();
      drone.position.y = 2.15 + Math.sin(t * 2.8) * 0.14;

      if (speed > 0.35) {
        const targetH = Math.atan2(-vel.x, -vel.y);
        let diff = targetH - droneHeading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        droneHeading += diff * Math.min(1, dt * 6.5);
      }

      const turnRate = droneHeading - prevHeading;
      prevHeading = droneHeading;
      rollAngle = THREE.MathUtils.lerp(
        rollAngle,
        THREE.MathUtils.clamp(-turnRate * 7.5, -0.35, 0.35),
        dt * 7
      );

      drone.rotation.order = 'YXZ';
      drone.rotation.y = droneHeading;
      drone.rotation.x = THREE.MathUtils.lerp(
        drone.rotation.x,
        -Math.min(0.32, speed * 0.016),
        dt * 6.5
      );
      drone.rotation.z = rollAngle;

      const caAmount = Math.min(0.00018, speed * 0.000008) + (boosting ? 0.00008 : 0);
      chromaticAberration.offset.x = THREE.MathUtils.lerp(chromaticAberration.offset.x, caAmount, dt * 6);
      chromaticAberration.offset.y = THREE.MathUtils.lerp(chromaticAberration.offset.y, caAmount, dt * 6);

      for (let i = trailCount - 1; i > 0; i--) {
        trailMeshes[i].position.lerp(trailMeshes[i - 1].position, Math.min(1, dt * 22));
      }
      trailMeshes[0].position.set(
        drone.position.x + Math.sin(droneHeading) * 0.65,
        drone.position.y,
        drone.position.z + Math.cos(droneHeading) * 0.65
      );

      const wpMat = waypoint.material as THREE.MeshBasicMaterial;
      if (wpMat.opacity > 0.01) {
        wpMat.opacity = Math.max(0, wpMat.opacity - dt * 0.85);
        const s = 1 + (1 - wpMat.opacity) * 0.85;
        waypoint.scale.set(s, s, 1);
      }

      let closest: ZoneId | null = null;
      let minD = Infinity;
      for (const z of ZONES) {
        const gx = z.position[0] + z.approachOffset[0];
        const gz = z.position[1] + z.approachOffset[1];
        const d = Math.hypot(drone.position.x - gx, drone.position.z - gz);
        if (d < 5.2 && d < minD) {
          minD = d;
          closest = z.id;
        }
        const pad = portalBeacons.get(z.id);
        if (pad) {
          const hot = closest === z.id || hoveredZone === z.id;
          const sc = hot ? 1.2 + Math.sin(t * 5) * 0.07 : 1 + Math.sin(t * 2) * 0.04;
          pad.scale.set(sc, sc, 1);
          (pad.material as THREE.MeshBasicMaterial).opacity = hot ? 0.95 : 0.45;
        }
      }

      if (closest !== lastNearby) {
        lastNearby = closest;
        onNearbyZoneChangeRef.current(closest);
      }

      orbitYaw = THREE.MathUtils.lerp(orbitYaw, orbitYawTarget, dt * 6.5);
      orbitPitch = THREE.MathUtils.lerp(orbitPitch, orbitPitchTarget, dt * 6.5);

      const chaseDist = 16.2 + speed * 0.14;
      const chaseH = 9.0 + orbitPitch * 12 + mouseNdcY * 0.9;
      chasePos.set(
        drone.position.x + Math.sin(orbitYaw) * chaseDist + mouseNdcX * 1.8 + introState.offsetX,
        chaseH + introState.offsetY,
        drone.position.z + Math.cos(orbitYaw) * chaseDist + introState.offsetZ
      );
      chaseLook.set(
        drone.position.x - Math.sin(orbitYaw) * 4.8,
        2.6,
        drone.position.z - Math.cos(orbitYaw) * 4.8
      );

      const focusWeight = zoneFocusBlendRef.current.weight;
      const swayX = Math.sin(t * 0.45) * 0.55 + mouseNdcX * 0.85;
      const swayY = Math.cos(t * 0.35) * 0.2 + mouseNdcY * 0.35;

      finalCamPos.set(
        THREE.MathUtils.lerp(chasePos.x, focusPosRef.current.x + swayX, focusWeight),
        THREE.MathUtils.lerp(chasePos.y, focusPosRef.current.y + swayY, focusWeight),
        THREE.MathUtils.lerp(chasePos.z, focusPosRef.current.z, focusWeight)
      );
      finalLook.lerpVectors(chaseLook, focusLookRef.current, focusWeight);

      camera.position.lerp(finalCamPos, Math.min(1, dt * 5.2));
      camera.lookAt(finalLook);

      const targetFov = THREE.MathUtils.lerp(48 + Math.min(9.5, speed * 0.38), 43, focusWeight);
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 4.5);
        camera.updateProjectionMatrix();
      }

      if (t - lastTelemetry > 0.065) {
        lastTelemetry = t;
        onTelemetryRef.current({
          x: drone.position.x,
          z: drone.position.z,
          heading: droneHeading,
          speed,
          boosting,
        });
      }

      composer.render(dt);
    };

    animate();

    return () => {
      isDisposed = true;
      mountSlotFnRef.current = null;
      introTween.kill();
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      envRT.dispose();
      skyline.forEach(mesh => {
        mesh.dispose();
        mesh.geometry.dispose();
      });
      materials.forEach(material => material.dispose());
      towerTex.dispose();
      beams.dispose();
      beams.geometry.dispose();
      beamMaterial.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full touch-none select-none"
      aria-label="ARGOS 3D World Canvas"
    />
  );
};
