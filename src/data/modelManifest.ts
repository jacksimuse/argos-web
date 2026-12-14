import { ZoneId } from './argosData';

export type ModelSlotId = 'drone' | ZoneId;

export interface ModelSlotConfig {
  id: ModelSlotId;
  label: string;
  url: string;
  /** Target max bounding dimension (in world units) for auto-normalization */
  targetSize: number;
  /** Y elevation of the model's base (or center if centerY=true) */
  baseY: number;
  /** Center vertically instead of resting base on baseY (used for hovering drone) */
  centerY?: boolean;
  /** Default Y rotation in radians */
  rotationY?: number;
  /** Offset relative to zone origin [x, y, z] */
  offset?: [number, number, number];
}

/**
 * 각 슬롯의 .glb 모델 설정입니다.
 * public/models/<id>.glb 파일을 교체하기만 하면 자동으로 스케일/높이가 맞춰져 적용됩니다.
 * (Tripo3D, Meshy, Spline, SketchUp, C4D, Poly Haven 등에서 받은 .glb 그대로 사용 가능)
 */
export const MODEL_MANIFEST: Record<ModelSlotId, ModelSlotConfig> = {
  drone: {
    id: 'drone',
    label: '스카우트 드론 (캐릭터)',
    url: '/models/drone.glb',
    targetSize: 2.85,
    baseY: 0,
    centerY: true,
    rotationY: Math.PI,
  },
  hub: {
    id: 'hub',
    label: '00 ARGOS 센트럴 타워',
    url: '/models/hub.glb',
    targetSize: 9.2,
    baseY: 0.42,
    rotationY: 0,
    offset: [0, 0, -1.0],
  },
  exhibition: {
    id: 'exhibition',
    label: '01 박람회 · 전시관',
    url: '/models/exhibition.glb',
    targetSize: 11.2,
    baseY: 0.42,
    rotationY: -Math.PI / 2,
    offset: [0, 0, 0.8],
  },
  ceremony: {
    id: 'ceremony',
    label: '02 진수식 · 조선소 독',
    url: '/models/ceremony.glb',
    targetSize: 11.8,
    baseY: 0.42,
    rotationY: -Math.PI / 2,
    offset: [0, 0, 0.8],
  },
  popup: {
    id: 'popup',
    label: '03 팝업 컨테이너 스트리트',
    url: '/models/popup.glb',
    targetSize: 10.6,
    baseY: 0.42,
    rotationY: -Math.PI / 2,
    offset: [0, 0, 0.8],
  },
  corporate: {
    id: 'corporate',
    label: '04 기업행사 · 아레나 무대',
    url: '/models/corporate.glb',
    targetSize: 11.2,
    baseY: 0.42,
    rotationY: -Math.PI / 2,
    offset: [0, 0, 0.7],
  },
  strategy: {
    id: 'strategy',
    label: '05 기획 · 제안서 스튜디오',
    url: '/models/strategy.glb',
    targetSize: 10.2,
    baseY: 0.42,
    rotationY: 0,
    offset: [0, 0, 0.6],
  },
  film: {
    id: 'film',
    label: '06 광고 · 영상 미디어 스튜디오',
    url: '/models/film.glb',
    targetSize: 10.8,
    baseY: 0.42,
    rotationY: Math.PI / 2,
    offset: [0, 0, 0.7],
  },
};
