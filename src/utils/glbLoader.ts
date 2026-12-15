import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { ModelSlotConfig } from '../data/modelManifest';
import { ZoneId } from '../data/argosData';

export interface LoadedModelResult {
  group: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  meshes: THREE.Object3D[];
}

let sharedLoader: GLTFLoader | null = null;

export function getGLBLoader(): GLTFLoader {
  if (sharedLoader) return sharedLoader;

  const dracoLoader = new DRACOLoader();
  // Local bundled Draco decoder (instant decoding, zero external CDN dependency)
  dracoLoader.setDecoderPath('/draco/');

  const loader = new GLTFLoader();
  loader.setDRACOLoader(dracoLoader);
  loader.setMeshoptDecoder(MeshoptDecoder);
  sharedLoader = loader;
  return loader;
}

/**
 * 어떤 툴(Tripo3D, Meshy, SketchUp, C4D, Spline, Poly Haven 등)에서 뽑은 .glb라도
 * 지정된 슬롯 크기(targetSize)와 바닥 높이(baseY)에 맞게 자동 정규화합니다.
 */
export function normalizeGLTF(
  gltf: GLTF,
  config: ModelSlotConfig,
  zoneId?: ZoneId
): LoadedModelResult {
  const wrapper = new THREE.Group();
  const root = gltf.scene;
  wrapper.add(root);

  // 1. Compute original bounding box
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = config.targetSize / maxDim;
  root.scale.setScalar(scale);

  // 2. Recompute scaled box to align X/Z center and Y bottom (or center)
  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  if (config.centerY) {
    root.position.y -= scaledCenter.y;
  } else {
    root.position.y -= scaledBox.min.y;
    root.position.y += config.baseY;
  }

  if (config.rotationY) {
    wrapper.rotation.y = config.rotationY;
  }
  if (config.offset) {
    wrapper.position.set(config.offset[0], config.offset[1], config.offset[2]);
  }

  // 3. Enhance PBR materials for IBL reflections & tag meshes for raycast interaction
  const meshes: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (zoneId) {
        mesh.userData.zoneId = zoneId;
      }
      meshes.push(mesh);
      // Smooth across UV seams while preserving hard architectural edges.
      if (!mesh.geometry.hasAttribute("normal") && !(mesh as THREE.SkinnedMesh).isSkinnedMesh && !mesh.morphTargetInfluences) {
        mesh.geometry = toCreasedNormals(mesh.geometry, Math.PI / 4);
      }

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m && 'envMapIntensity' in m) {
          const std = m as THREE.MeshStandardMaterial;
          if (mesh.geometry.hasAttribute("normal")) std.flatShading = false;
          if (std.map) std.map.anisotropy = 8;
          std.envMapIntensity = 0.85;
          std.needsUpdate = true;
        }
      });
    }
  });

  // 4. Auto-play embedded glTF animations if present
  let mixer: THREE.AnimationMixer | null = null;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(root);
    gltf.animations.forEach((clip) => {
      mixer!.clipAction(clip).play();
    });
  }

  return { group: wrapper, mixer, meshes };
}

export async function loadGLBSlot(
  config: ModelSlotConfig,
  zoneId?: ZoneId,
  overrideUrl?: string
): Promise<LoadedModelResult> {
  const loader = getGLBLoader();
  const url = overrideUrl || config.url;
  const gltf = await loader.loadAsync(url);
  return normalizeGLTF(gltf, config, zoneId);
}
