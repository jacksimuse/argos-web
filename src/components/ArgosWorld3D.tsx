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

export interface DroneTelemetry {
  x: number;
  z: number;
  heading: number;
  speed: number;
  boosting: boolean;
}

interface ArgosWorld3DProps {
  activeZone: ZoneId | null;
  flyToRequest: { zoneId: ZoneId; autoEnter: boolean; nonce: number } | null;
  paused: boolean;
  onEnterZone: (zoneId: ZoneId) => void;
  onNearbyZoneChange: (zoneId: ZoneId | null) => void;
  onTelemetry: (telemetry: DroneTelemetry) => void;
  onUserInteracted: () => void;
  onReady: () => void;
}

/** Procedural lit skyscraper facade texture (0 KB network) */
function createSkyscraperTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#06080c';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = '#0c1018';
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

/** Custom GLSL wet reflective nocturnal concrete floor with specular puddles & light pools */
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

        // Multi-scale wet asphalt micro-grain + rain puddles
        float puddle = noise(p * 0.13) * 0.6 + noise(p * 0.42 + 2.1) * 0.3 + noise(p * 1.4) * 0.1;
        float wetness = smoothstep(0.35, 0.72, puddle);

        // Fresnel grazing sheen for realistic wet street reflectance
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);

        vec3 col = mix(vec3(0.022, 0.026, 0.035), vec3(0.052, 0.062, 0.084), wetness);
        col += vec3(0.03, 0.045, 0.075) * fresnel * wetness;

        // Subtle poured concrete architectural joints
        vec2 g1 = abs(fract(p / 6.0 - 0.5) - 0.5) / fwidth(p / 6.0);
        float line1 = 1.0 - min(min(g1.x, g1.y), 1.0);
        col += vec3(0.07, 0.09, 0.12) * line1 * 0.34 * smoothstep(74.0, 18.0, distFromCenter);

        // Subtle plaza guide rings
        float r1 = smoothstep(0.14, 0.0, abs(distFromCenter - 11.5));
        float r2 = smoothstep(0.16, 0.0, abs(distFromCenter - 34.0));
        col += vec3(0.72, 1.0, 0.1) * r1 * 0.28;
        col += vec3(0.24, 0.36, 0.54) * r2 * 0.34;

        // Wet puddle reflections under each architectural monument
        for (int i = 0; i < 7; i++) {
          float d = length(p - uZonePos[i]);
          float pool = exp(-d * 0.09) * (0.32 + wetness * 0.95) * (1.0 + fresnel * 0.8);
          float ripple = 0.93 + 0.07 * sin(d * 1.5 - uTime * 1.5);
          col += uZoneCol[i] * pool * 0.28 * ripple;
        }

        // Real-time wet reflection beneath the hovering Scout Drone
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

export const ArgosWorld3D: React.FC<ArgosWorld3DProps> = ({
  activeZone,
  flyToRequest,
  paused,
  onEnterZone,
  onNearbyZoneChange,
  onTelemetry,
  onUserInteracted,
  onReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const activeZoneRef = useRef<ZoneId | null>(activeZone);
  const pausedRef = useRef<boolean>(paused);
  const onEnterZoneRef = useRef(onEnterZone);
  const onNearbyZoneChangeRef = useRef(onNearbyZoneChange);
  const onTelemetryRef = useRef(onTelemetry);
  const onUserInteractedRef = useRef(onUserInteracted);
  const autopilotRef = useRef<{
    targetX: number;
    targetZ: number;
    enterZoneId: ZoneId | null;
  } | null>(null);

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
    onUserInteractedRef.current = onUserInteracted;
  }, [onEnterZone, onNearbyZoneChange, onTelemetry, onUserInteracted]);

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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. High-Performance WebGL2 Renderer + Physical IBL Environment
    const renderer = new THREE.WebGLRenderer({
      powerPreference: 'high-performance',
      antialias: false,
      stencil: false,
      depth: false,
    });
    const dpr = Math.min(window.devicePixelRatio, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.NoToneMapping; // Handled by pmndrs AgX ToneMappingEffect!
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05060a);
    scene.fog = new THREE.FogExp2(0x05060a, 0.0108);

    // Physical studio IBL reflections (makes metals & glass look genuinely physical, 0 KB)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.58;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / container.clientHeight,
      0.5,
      260
    );

    // 2. pmndrs/postprocessing Filmic Pipeline (Mipmap Bloom + Chromatic Aberration + GPU Grain + Vignette + AgX)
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
      offset: new THREE.Vector2(0.00045, 0.00045),
      radialModulation: true,
      modulationOffset: 0.32,
    });

    const noiseEffect = new NoiseEffect({
      premultiply: true,
      blendFunction: BlendFunction.SOFT_LIGHT,
    });
    noiseEffect.blendMode.opacity.value = 0.2;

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
    const hemi = new THREE.HemisphereLight(0x8fb4ff, 0x090b12, 0.68);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xe4eeff, 1.25);
    keyLight.position.set(36, 56, 26);
    scene.add(keyLight);

    const backRim = new THREE.DirectionalLight(0x3b82f6, 0.75);
    backRim.position.set(-42, 24, -36);
    scene.add(backRim);

    // 4. Wet Reflective Asphalt Floor (Custom GLSL Shader)
    const wetFloorMat = createWetFloorMaterial();
    const floor = new THREE.Mesh(new THREE.CircleGeometry(132, 72), wetFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.name = 'ground';
    scene.add(floor);

    // 5. Surrounding Nocturnal Metropolis Skyline (InstancedMesh: 170 towers in 1 draw call)
    const towerCount = 170;
    const towerTex = createSkyscraperTexture();
    const towerGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerMat = new THREE.MeshStandardMaterial({
      map: towerTex,
      emissiveMap: towerTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.75,
      roughness: 0.42,
      metalness: 0.62,
    });
    const skyline = new THREE.InstancedMesh(towerGeo, towerMat, towerCount);
    const dummy = new THREE.Object3D();
    const beaconPositions: THREE.Vector3[] = [];

    for (let i = 0; i < towerCount; i++) {
      const angle = (i / towerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const dist = 52 + Math.random() * 58;
      const w = 3.5 + Math.random() * 6.5;
      const d = 3.5 + Math.random() * 6.5;
      const h = 14 + Math.pow(Math.random(), 1.35) * 54;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;

      dummy.position.set(x, h * 0.5, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = Math.floor(Math.random() * 4) * (Math.PI / 2);
      dummy.updateMatrix();
      skyline.setMatrixAt(i, dummy.matrix);

      if (h > 40 && i % 3 === 0) {
        beaconPositions.push(new THREE.Vector3(x, h + 0.6, z));
      }
    }
    skyline.instanceMatrix.needsUpdate = true;
    scene.add(skyline);

    const strobeGeo = new THREE.SphereGeometry(0.26, 6, 6);
    const strobeMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
    const strobes = beaconPositions.map((pos) => {
      const m = new THREE.Mesh(strobeGeo, strobeMat);
      m.position.copy(pos);
      scene.add(m);
      return m;
    });

    // 6. Living Orbital City Light Streams
    interface TrafficStreak {
      mesh: THREE.Mesh;
      radius: number;
      angle: number;
      speed: number;
      y: number;
    }
    const trafficStreaks: TrafficStreak[] = [];
    const streakGeo = new THREE.BoxGeometry(0.16, 0.12, 4.2);
    const streakColors = [0xb8ff1a, 0x4da3ff, 0xff5c7a, 0xffffff, 0xffb84d];
    for (let i = 0; i < 42; i++) {
      const col = streakColors[i % streakColors.length];
      const mesh = new THREE.Mesh(streakGeo, new THREE.MeshBasicMaterial({ color: col }));
      const radius = 43 + (i % 4) * 5.2;
      const dir = i % 2 === 0 ? 1 : -1;
      trafficStreaks.push({
        mesh,
        radius,
        angle: Math.random() * Math.PI * 2,
        speed: dir * (0.12 + Math.random() * 0.16),
        y: 3.5 + (i % 5) * 4.2,
      });
      scene.add(mesh);
    }

    // Subtle Atmospheric Rain Particles
    const rainCount = 340;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 110;
      rainPositions[i * 3 + 1] = Math.random() * 34;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 110;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({
        color: 0xa6c4ee,
        size: 0.14,
        transparent: true,
        opacity: 0.3,
      })
    );
    scene.add(rainPoints);

    // Physical PBR Materials (catch real RoomEnvironment IBL reflections!)
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e1118,
      roughness: 0.26,
      metalness: 0.78,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const brushedSteel = new THREE.MeshStandardMaterial({
      color: 0x2c3342,
      roughness: 0.24,
      metalness: 0.9,
    });
    const matteArchWhite = new THREE.MeshStandardMaterial({
      color: 0xdce3ed,
      roughness: 0.4,
      metalness: 0.22,
    });
    const darkGlass = new THREE.MeshPhysicalMaterial({
      color: 0x0b101a,
      roughness: 0.08,
      metalness: 0.15,
      transmission: 0.2,
      reflectivity: 0.95,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.84,
    });

    const clickableMeshes: THREE.Object3D[] = [];
    const billboardMaterials: Map<ZoneId, THREE.ShaderMaterial> = new Map();
    const portalBeacons: Map<ZoneId, THREE.Mesh> = new Map();
    const animatedCallbacks: Array<(t: number, dt: number) => void> = [];

    // 7. Build Monumental Central HUB + 6 Architectural Districts + In-World LED Billboards
    ZONES.forEach((zone) => {
      const colorNum = new THREE.Color(zone.color).getHex();
      const neonMat = new THREE.MeshBasicMaterial({ color: colorNum });
      const softGlowMat = new THREE.MeshStandardMaterial({
        color: colorNum,
        emissive: colorNum,
        emissiveIntensity: 1.8,
        roughness: 0.18,
      });

      const group = new THREE.Group();
      group.position.set(zone.position[0], 0, zone.position[1]);
      group.userData.zoneId = zone.id;
      scene.add(group);

      if (zone.id !== 'hub') {
        const dx = zone.position[0];
        const dz = zone.position[1];
        const dist = Math.hypot(dx, dz);
        const strip = new THREE.Mesh(
          new THREE.PlaneGeometry(0.12, dist - 14),
          new THREE.MeshBasicMaterial({
            color: colorNum,
            transparent: true,
            opacity: 0.55,
          })
        );
        strip.rotation.x = -Math.PI / 2;
        strip.rotation.z = Math.atan2(dx, dz);
        strip.position.set(dx * 0.5, 0.03, dz * 0.5);
        scene.add(strip);
      }

      const baseW = zone.id === 'hub' ? 7.6 : 10.4;
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(baseW, 0.42, baseW * 0.85),
        obsidianMat
      );
      plinth.position.y = 0.21;
      plinth.userData.zoneId = zone.id;
      group.add(plinth);
      clickableMeshes.push(plinth);

      addCrispEdges(group, baseW + 0.06, 0.44, baseW * 0.85 + 0.06, colorNum, 0, 0.22, 0, 0.65);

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
      clickableMeshes.push(portalPad);

      const pLight = new THREE.PointLight(colorNum, zone.id === 'hub' ? 24 : 20, 26, 1.7);
      pLight.position.set(0, 6.5, 0);
      group.add(pLight);

      // In-World Architectural LED Billboard
      const bbTex = createBillboardTexture(zone);
      const bbMat = createBillboardMaterial(bbTex, zone.color);
      billboardMaterials.set(zone.id, bbMat);

      const bbWidth = zone.id === 'hub' ? 6.8 : 7.8;
      const bbHeight = bbWidth * (420 / 768);
      const bbGroup = new THREE.Group();
      const faceAngle = zone.id === 'hub' ? 0 : Math.atan2(-zone.position[0], -zone.position[1]);
      bbGroup.rotation.y = faceAngle;
      group.add(bbGroup);

      const bbFrame = new THREE.Mesh(
        new THREE.BoxGeometry(bbWidth + 0.35, bbHeight + 0.35, 0.36),
        brushedSteel
      );
      const bbY = zone.id === 'hub' ? 8.2 : 7.8;
      bbFrame.position.set(0, bbY, -1.6);
      bbFrame.userData.zoneId = zone.id;
      bbGroup.add(bbFrame);
      clickableMeshes.push(bbFrame);

      const bbScreen = new THREE.Mesh(new THREE.PlaneGeometry(bbWidth, bbHeight), bbMat);
      bbScreen.position.set(0, bbY, -1.4);
      bbScreen.userData.zoneId = zone.id;
      bbGroup.add(bbScreen);
      clickableMeshes.push(bbScreen);

      const pylonL = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, bbY - bbHeight * 0.4, 0.26),
        brushedSteel
      );
      pylonL.position.set(-bbWidth * 0.38, (bbY - bbHeight * 0.4) * 0.5, -1.6);
      const pylonR = pylonL.clone();
      pylonR.position.x = bbWidth * 0.38;
      bbGroup.add(pylonL, pylonR);

      if (zone.id === 'hub') {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 2.6), obsidianMat);
        tower.position.set(0, 6.9, -2.5);
        tower.userData.zoneId = zone.id;
        group.add(tower);
        clickableMeshes.push(tower);

        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 13.2, 2.7), neonMat);
        spine.position.set(0, 6.9, -2.5);
        group.add(spine);

        const gyroA = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.055, 12, 64), brushedSteel);
        gyroA.position.set(0, 3.6, 0.6);
        const gyroB = new THREE.Mesh(new THREE.TorusGeometry(4.1, 0.04, 12, 64), neonMat);
        gyroB.position.set(0, 3.6, 0.6);
        group.add(gyroA, gyroB);

        const skyBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.6, 2.8, 38, 24, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xb8ff1a,
            transparent: true,
            opacity: 0.04,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        skyBeam.position.set(0, 20, -2.5);
        group.add(skyBeam);

        animatedCallbacks.push((t) => {
          gyroA.rotation.x = t * 0.38;
          gyroA.rotation.y = t * 0.28;
          gyroB.rotation.z = -t * 0.25;
          gyroB.rotation.x = Math.PI / 3 + Math.sin(t * 0.5) * 0.18;
        });
      } else if (zone.id === 'exhibition') {
        const hall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.2, 5.4), darkGlass);
        hall.position.set(0, 2.5, 0.6);
        hall.userData.zoneId = zone.id;
        group.add(hall);
        clickableMeshes.push(hall);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 6.4), matteArchWhite);
        roof.position.set(0, 4.75, 0.6);
        group.add(roof);
        addCrispEdges(group, 9.65, 1.15, 6.45, colorNum, 0, 5.25, 0.6, 0.72);

        const sculpture = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), softGlowMat);
        sculpture.position.set(0, 2.5, 0.6);
        group.add(sculpture);
        animatedCallbacks.push((t) => {
          sculpture.rotation.y = t * 0.65;
          sculpture.position.y = 2.5 + Math.sin(t * 1.8) * 0.22;
        });
      } else if (zone.id === 'ceremony') {
        const water = new THREE.Mesh(
          new THREE.BoxGeometry(8.2, 0.3, 3.8),
          new THREE.MeshPhysicalMaterial({
            color: 0x0e2f6e,
            emissive: 0x16449c,
            emissiveIntensity: 0.7,
            roughness: 0.08,
            clearcoat: 1.0,
          })
        );
        water.position.set(0, 0.52, 0.6);
        group.add(water);

        const subGroup = new THREE.Group();
        const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 4.6, 10, 20), brushedSteel);
        hull.rotation.z = Math.PI / 2;
        hull.position.set(0, 1.55, 0.6);
        hull.userData.zoneId = zone.id;
        subGroup.add(hull);
        clickableMeshes.push(hull);

        const sail = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 0.55), matteArchWhite);
        sail.position.set(0.45, 2.55, 0.6);
        subGroup.add(sail);

        const hullGlow = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 1.7), neonMat);
        hullGlow.position.set(0, 1.55, 0.6);
        subGroup.add(hullGlow);
        group.add(subGroup);

        const legA = new THREE.Mesh(new THREE.BoxGeometry(0.48, 8.2, 0.48), matteArchWhite);
        legA.position.set(-4.1, 4.4, 0.6);
        const legB = legA.clone();
        legB.position.x = 4.1;
        const gantryTop = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.65, 0.8), brushedSteel);
        gantryTop.position.set(0, 8.6, 0.6);
        const gantryGlow = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.1, 0.86), neonMat);
        gantryGlow.position.set(0, 8.25, 0.6);
        group.add(legA, legB, gantryTop, gantryGlow);

        animatedCallbacks.push((t) => {
          subGroup.position.y = Math.sin(t * 1.2) * 0.09;
        });
      } else if (zone.id === 'popup') {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.4, 3.0), brushedSteel);
        lower.position.set(-0.6, 1.6, 0.8);
        lower.userData.zoneId = zone.id;
        group.add(lower);
        clickableMeshes.push(lower);

        const upper = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 2.8), matteArchWhite);
        upper.position.set(0.7, 3.9, 0.3);
        upper.rotation.y = 0.22;
        upper.userData.zoneId = zone.id;
        group.add(upper);
        clickableMeshes.push(upper);

        const edge = addCrispEdges(group, 5.85, 2.32, 2.95, colorNum, 0.7, 3.9, 0.3, 0.9);
        edge.rotation.y = 0.22;

        const beaconCube = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), softGlowMat);
        beaconCube.position.set(-2.9, 4.2, 1.8);
        group.add(beaconCube);
        animatedCallbacks.push((t) => {
          beaconCube.rotation.y = t * 0.9;
          beaconCube.rotation.x = t * 0.6;
          beaconCube.position.y = 4.1 + Math.sin(t * 2.1) * 0.25;
        });
      } else if (zone.id === 'corporate') {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.8, 4.6), obsidianMat);
        deck.position.set(0, 0.82, 0.5);
        deck.userData.zoneId = zone.id;
        group.add(deck);
        clickableMeshes.push(deck);

        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(4.2, 0.26, 12, 42, Math.PI),
          matteArchWhite
        );
        arch.position.set(0, 1.2, 0.5);
        group.add(arch);

        const archLine = new THREE.Mesh(
          new THREE.TorusGeometry(4.22, 0.07, 8, 42, Math.PI),
          neonMat
        );
        archLine.position.set(0, 1.2, 0.82);
        group.add(archLine);

        const spotMat = new THREE.MeshBasicMaterial({
          color: colorNum,
          transparent: true,
          opacity: 0.075,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const s1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 5.8, 18, 1, true), spotMat);
        s1.position.set(-2.1, 3.4, 0.2);
        const s2 = s1.clone();
        s2.position.x = 2.1;
        group.add(s1, s2);
        animatedCallbacks.push((t) => {
          s1.rotation.z = Math.sin(t * 0.9) * 0.34;
          s2.rotation.z = -Math.sin(t * 0.9 + 0.7) * 0.34;
        });
      } else if (zone.id === 'strategy') {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.8, 5.8), darkGlass);
        cube.position.set(0, 2.32, 0.4);
        cube.userData.zoneId = zone.id;
        group.add(cube);
        clickableMeshes.push(cube);
        addCrispEdges(group, 6.0, 4.0, 6.0, colorNum, 0, 2.32, 0.4, 0.8);

        const holo1 = addCrispEdges(group, 4.4, 0.06, 4.4, colorNum, 0, 4.9, 0.4, 0.9);
        const holo2 = addCrispEdges(group, 3.0, 0.06, 3.0, 0xffffff, 0, 5.65, 0.4, 0.85);
        animatedCallbacks.push((t) => {
          holo1.rotation.y = t * 0.45;
          holo2.rotation.y = -t * 0.65;
          holo2.position.y = 5.65 + Math.sin(t * 1.8) * 0.18;
        });
      } else if (zone.id === 'film') {
        const wall = new THREE.Mesh(
          new THREE.CylinderGeometry(4.6, 4.6, 4.2, 28, 1, true, Math.PI * 0.72, Math.PI * 0.56),
          new THREE.MeshBasicMaterial({
            color: colorNum,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
          })
        );
        wall.position.set(0, 2.55, 0.4);
        wall.userData.zoneId = zone.id;
        group.add(wall);
        clickableMeshes.push(wall);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 0.55), matteArchWhite);
        rail.position.set(0.3, 0.52, 1.8);
        group.add(rail);

        const dolly = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.7), brushedSteel);
        body.position.y = 1.6;
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.55, 16), neonMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(0, 1.6, -0.5);
        const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.35, 1.0, 8), matteArchWhite);
        stand.position.y = 0.95;
        dolly.add(body, lens, stand);
        dolly.position.set(0.3, 0.45, 1.8);
        group.add(dolly);
        animatedCallbacks.push((t) => {
          dolly.position.x = 0.3 + Math.sin(t * 0.85) * 2.0;
        });
      }
    });

    // 8. Hero Character: Sleek Brushed-Titanium ARGOS Scout Drone + Ion Wake
    const drone = new THREE.Group();
    drone.position.set(0, 2.1, 14.5);
    scene.add(drone);

    const chassis = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 0.32, 8), brushedSteel);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.14, 8), matteArchWhite);
    cap.position.y = 0.2;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.15, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xb8ff1a })
    );
    visor.position.set(0, -0.02, -0.45);
    drone.add(chassis, cap, visor);

    const rotors: THREE.Mesh[] = [];
    [Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, -Math.PI / 4].forEach((ang) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 1.05), obsidianMat);
      arm.position.set(Math.sin(ang) * 0.55, 0.04, Math.cos(ang) * 0.55);
      arm.rotation.y = ang;
      drone.add(arm);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.032, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xb8ff1a })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(Math.sin(ang) * 0.92, 0.09, Math.cos(ang) * 0.92);
      drone.add(ring);
      rotors.push(ring);
    });

    const droneSpot = new THREE.PointLight(0xb8ff1a, 10, 12, 2);
    droneSpot.position.set(0, -0.4, 0);
    drone.add(droneSpot);

    const trailCount = 24;
    const trailMeshes: THREE.Mesh[] = [];
    const trailGeo = new THREE.SphereGeometry(0.08, 6, 6);
    for (let i = 0; i < trailCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xb8ff1a,
        transparent: true,
        opacity: (1 - i / trailCount) * 0.55,
      });
      const m = new THREE.Mesh(trailGeo, mat);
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

    // 9. GSAP Intro Camera Sweep (Skyline establishing shot -> Drone chase lock!)
    const introState = { offsetY: 32, offsetZ: 36, offsetX: 16, bloomBoost: 1.35 };
    const introTween = gsap.to(introState, {
      offsetY: 0,
      offsetZ: 0,
      offsetX: 0,
      bloomBoost: 0.88,
      duration: 2.2,
      ease: 'expo.out',
    });

    // 10. Input, Click-to-Move, AND Drag-to-Orbit Camera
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
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      hoveredZone = (hits[0]?.object.userData.zoneId as ZoneId | undefined) ?? null;
      renderer.domElement.style.cursor = hoveredZone ? 'pointer' : 'crosshair';
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (pausedRef.current || activeZoneRef.current) return;

      // Treat short pointer tap (< 8px drag) as click-to-fly / enter billboard!
      if (dragMoved < 8) {
        markInteracted();
        updatePointer(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);

        const zoneHits = raycaster.intersectObjects(clickableMeshes, false);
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

    // 11. Main Animation Loop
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

      for (const fn of animatedCallbacks) fn(t, dt);

      strobes.forEach((s, idx) => {
        s.visible = Math.sin(t * 2.4 + idx * 1.7) > 0.35;
      });

      for (const ts of trafficStreaks) {
        ts.angle += ts.speed * dt;
        ts.mesh.position.set(Math.cos(ts.angle) * ts.radius, ts.y, Math.sin(ts.angle) * ts.radius);
        ts.mesh.rotation.y = -ts.angle;
      }

      const rArr = rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        rArr[i * 3 + 1] -= dt * 7.5;
        if (rArr[i * 3 + 1] < 0) rArr[i * 3 + 1] = 34;
      }
      rainGeo.attributes.position.needsUpdate = true;

      // Drone movement relative to camera orbit yaw!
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
        // Rotate WASD input by current orbit yaw so "W" always flies forward on screen!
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
      drone.position.y = 2.05 + Math.sin(t * 2.8) * 0.14;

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

      rotors.forEach((r, idx) => {
        r.rotation.z = t * (idx % 2 === 0 ? 15 : -15);
      });

      // Dynamic optical chromatic aberration reacts smoothly to speed & boost!
      const caAmount = 0.00045 + Math.min(0.0022, speed * 0.000075) + (boosting ? 0.0012 : 0);
      chromaticAberration.offset.x = THREE.MathUtils.lerp(chromaticAberration.offset.x, caAmount, dt * 6);
      chromaticAberration.offset.y = THREE.MathUtils.lerp(chromaticAberration.offset.y, caAmount, dt * 6);

      for (let i = trailCount - 1; i > 0; i--) {
        trailMeshes[i].position.lerp(trailMeshes[i - 1].position, Math.min(1, dt * 22));
      }
      trailMeshes[0].position.set(
        drone.position.x + Math.sin(droneHeading) * 0.6,
        drone.position.y,
        drone.position.z + Math.cos(droneHeading) * 0.6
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

      // Smooth damped drag-orbit + GSAP intro + GSAP zone hero focus blend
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
      introTween.kill();
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      envRT.dispose();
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
