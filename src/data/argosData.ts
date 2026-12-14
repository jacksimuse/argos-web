export type ZoneId =
  | 'hub'
  | 'exhibition'
  | 'ceremony'
  | 'popup'
  | 'corporate'
  | 'strategy'
  | 'film';

export interface ProjectItem {
  id: string;
  zoneId: Exclude<ZoneId, 'hub'>;
  title: string;
  client: string;
  year: string;
  summary: string;
  description: string;
  scopes: string[];
  highlightMetric?: string;
  /** 실제 현장 사진/영상은 public/media/ 에 넣고 경로를 연결하세요 */
  imageUrl?: string;
}

export interface ZoneConfig {
  id: ZoneId;
  index: string;
  code: string;
  shortLabel: string;
  titleKo: string;
  titleEn: string;
  billboardLines: [string, string];
  subtitle: string;
  /** Cohesive nocturnal palette (restrained editorial lighting, no harsh rainbow) */
  color: string;
  position: [number, number]; // [x, z]
  approachOffset: [number, number]; // where drone parks in front of billboard
  cameraOffset: [number, number, number]; // cinematic low-angle camera offset when focused
  architectureTag: string;
  capabilities: string[];
}

export const ARGOS_BRAND = {
  name: 'ARGOS',
  taglineEn: 'IDEAS INTO EXPERIENCE',
  taglineKo: '대담한 아이디어, 완벽한 실행',
  subCopy:
    '기획부터 3D 공간 설계, 영상 제작, 현장 시스템 운영까지 — 100개 이상의 브랜드와 500회 이상의 현장을 완성한 올인원 크리에이티브 에이전시.',
  stats: [
    { value: '100+', label: 'BRANDS' },
    { value: '500+', label: 'PROJECTS' },
    { value: 'ALL-IN-ONE', label: 'EXECUTION' },
    { value: '2020—', label: 'SEOUL / PAJU' },
  ],
  contact: {
    email: 'info@agencyargos.com',
    website: 'https://agencyargos.com',
    blog: 'https://blog.naver.com/agencyargos',
    location: '파주 · 서울 수도권 및 전국/글로벌 수행',
  },
};

// Organized along a nocturnal architectural boulevard & grand plaza
export const ZONES: ZoneConfig[] = [
  {
    id: 'hub',
    index: '00',
    code: 'PLAZA 00',
    shortLabel: 'ARGOS',
    titleKo: '아르고스 센트럴 타워',
    titleEn: 'ARGOS CENTRAL MONOLITH',
    billboardLines: ['ARGOS', 'NEW ERA // 500+'],
    subtitle: '전략, 크리에이티브, 현장 실행을 하나로 잇는 아르고스의 코어 프로세스',
    color: '#B8FF1A',
    position: [0, 0],
    approachOffset: [0, 8.5],
    cameraOffset: [-4.5, 4.2, 13.5],
    architectureTag: 'CENTRAL MONOLITH',
    capabilities: [
      '전략 기획 & 컨셉 디렉팅',
      '브랜딩 · 3D 공간 설계',
      '영상 · 모션 콘텐츠 제작',
      '현장 시스템 & 총괄 운영',
    ],
  },
  {
    id: 'exhibition',
    index: '01',
    code: 'DIST 01',
    shortLabel: '박람회·전시',
    titleKo: '박람회 · 전시 공간',
    titleEn: 'EXHIBITION & EXPO',
    billboardLines: ['EXHIBITION', 'INTERBATTERY / COEX'],
    subtitle: '코엑스 대형 독립 부스부터 국가기관 아카이브 전시관까지, 공간의 동선과 시선을 설계합니다.',
    color: '#B8FF1A',
    position: [0, -34],
    approachOffset: [0, 9.5],
    cameraOffset: [-6.0, 4.8, 14.5],
    architectureTag: 'TRUSS GLASS PAVILION',
    capabilities: [
      '코엑스·벡스코 대형 박람회 독립 부스',
      '3D 공간 설계 및 인터랙티브 체험 존',
      '국가기관·기업 기념 전시관 연출',
      '현장 이벤트·게임·운영 총괄',
    ],
  },
  {
    id: 'ceremony',
    index: '02',
    code: 'DIST 02',
    shortLabel: '진수식·국가행사',
    titleKo: '진수식 · 국가행사',
    titleEn: 'DRY DOCK & CEREMONY',
    billboardLines: ['CEREMONY', 'SUBMARINE LAUNCH'],
    subtitle: '잠수함 진수식과 대통령 주관 국가행사 — 단 하나의 오차도 허용하지 않는 대형 의전과 연출.',
    color: '#4DA3FF',
    position: [30, -17],
    approachOffset: [-8.5, 5.2],
    cameraOffset: [-13.5, 5.4, 8.5],
    architectureTag: 'SHIPYARD GANTRY DOCK',
    capabilities: [
      '잠수함·선박 진수식 기획 및 연출',
      '대통령·정부 주관 국가행사 의전 운영',
      '조선소 다원 생중계 동시 선포식',
      'VIP 의전 · 케이터링 · 기념품 일괄 제작',
    ],
  },
  {
    id: 'popup',
    index: '03',
    code: 'DIST 03',
    shortLabel: '팝업',
    titleKo: '팝업 · 액티베이션',
    titleEn: 'POP-UP STREET',
    billboardLines: ['POP-UP', 'SEOUL TO NEW YORK'],
    subtitle: '성수동에서 뉴욕까지, 도시 한복판에 브랜드의 세계관을 세우는 오프라인 팝업 경험.',
    color: '#FF5C7A',
    position: [30, 17],
    approachOffset: [-8.5, -5.2],
    cameraOffset: [-13.5, 4.6, -7.5],
    architectureTag: 'CONTAINER BOULEVARD',
    capabilities: [
      '신제품 론칭 팝업스토어 기획·VMD',
      '글로벌(뉴욕 등) 콜라보 이벤트 디자인',
      '전국 순회 로드쇼 및 야외 페스티벌',
      '체험 포토존 · 굿즈 · 바이럴 프로모션',
    ],
  },
  {
    id: 'corporate',
    index: '04',
    code: 'DIST 04',
    shortLabel: '기업행사·세미나',
    titleKo: '기업 사내행사 · 세미나',
    titleEn: 'CORPORATE ARENA',
    billboardLines: ['CORPORATE', 'STAGE & SEMINAR'],
    subtitle: '창립기념식, 패밀리데이, 캠핑 워크샵, 글로벌 컨퍼런스까지 기업의 문화를 무대로 옮깁니다.',
    color: '#FFB84D',
    position: [0, 34],
    approachOffset: [0, -9.5],
    cameraOffset: [6.0, 4.8, -14.5],
    architectureTag: 'GRAND STAGE ARENA',
    capabilities: [
      '창립기념식 · 비전선포식 · 파트너스 데이',
      '패밀리데이 · 캠핑 워크샵 · VIP 골프대회',
      '글로벌 산업 세미나 · 컨퍼런스 운영',
      '무대 · 음향 · 조명 · 생중계 통합 시스템',
    ],
  },
  {
    id: 'strategy',
    index: '05',
    code: 'DIST 05',
    shortLabel: '기획·제안서',
    titleKo: '기획 · 제안서 · 브랜딩',
    titleEn: 'STRATEGY LAB',
    billboardLines: ['STRATEGY', 'PROPOSAL & BRAND'],
    subtitle: '수주를 결정짓는 논리적 기획서, 압도적 시각 밀도의 입찰 제안서 및 통합 브랜드 아이덴티티.',
    color: '#5CE1FF',
    position: [-30, 17],
    approachOffset: [8.5, -5.2],
    cameraOffset: [13.5, 4.6, -7.5],
    architectureTag: 'BLUEPRINT MONOLITH',
    capabilities: [
      '대기업·공공기관 입찰 제안서 및 PT 덱',
      '행사·전시 마스터플랜 및 통합 브랜딩',
      '브랜드 스토리텔링 · 키비주얼 · 인쇄물',
      '임원 발표 자료 및 IR 덱 디자인',
    ],
  },
  {
    id: 'film',
    index: '06',
    code: 'DIST 06',
    shortLabel: '광고·영상제작',
    titleKo: '광고 · 영상 · 3D 모션',
    titleEn: 'CINEMA & MOTION',
    billboardLines: ['FILM & 3D', 'MEDIA WALL STUDIO'],
    subtitle: '초대형 LED를 압도하는 진수식 오프닝 필름, 3D 모션그래픽, 브랜드 광고 및 행사 다큐멘터리.',
    color: '#A970FF',
    position: [-30, -17],
    approachOffset: [8.5, 5.2],
    cameraOffset: [13.5, 5.0, 8.5],
    architectureTag: 'CURVED LED STAGE',
    capabilities: [
      '진수식·대형 행사 초대형 LED 오프닝 영상',
      '전시 부스 3D 모션그래픽 & 아나모픽 비주얼',
      '기업·공공기관 유튜브 및 디지털 광고 필름',
      '현장 스케치 · 하이라이트 다큐멘터리 제작',
    ],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'ex-sungrow-interbattery',
    zoneId: 'exhibition',
    title: '선그로우 인터배터리 2026 기업 부스',
    client: 'SUNGROW POWER KOREA',
    year: '2026',
    summary: '코엑스 4개 홀 규모 글로벌 에너지 리더 선그로우의 대형 독립 전시 부스 통합 연출',
    description:
      '글로벌 태양광·ESS 선도 기업 선그로우 파워 코리아의 브랜드 스케일을 압도적인 건축형 부스 디자인, 대형 LED 미디어, 현장 인터랙티브 게임 이벤트와 통합 운영으로 구현했습니다.',
    scopes: ['독립 부스 설계', '3D 공간 연출', '홍보 영상', '체험 게임 제작', '현장 총괄'],
    highlightMetric: 'COEX 4 HALLS // INDEPENDENT BOOTH',
  },
  {
    id: 'ex-hanwha-systems',
    zoneId: 'exhibition',
    title: 'AI 기반 해양무인체계 전시 연출',
    client: '한화시스템',
    year: '2025',
    summary: '첨단 방산·AI 해양무인체계 기술력을 직관적으로 전달한 방산·테크 전시 프로젝트',
    description:
      '복잡한 첨단 국방·해양무인체계 기술을 국내외 바이어와 관람객이 즉각 이해할 수 있도록 공간 조형, 디스플레이 연출, 테크 비주얼을 정밀하게 설계했습니다.',
    scopes: ['전시 기획', '공간·그래픽 디자인', '디스플레이 연출', '현장 시스템'],
    highlightMetric: 'DEFENSE & AI MARINE TECH',
  },
  {
    id: 'ex-green-energy',
    zoneId: 'exhibition',
    title: '국제그린에너지엑스포 (GS Global · Light Sun)',
    client: 'GS GLOBAL / LIGHT SUN',
    year: '2025',
    summary: '글로벌 에너지 기업 독립 전시관 및 선그로우 FXCO 브랜드 기획전 연속 수행',
    description:
      '개방형 부스 구조와 바이어 상담 동선을 정교하게 분리 설계하여 전시 주목도와 비즈니스 미팅 전환율을 동시에 극대화했습니다.',
    scopes: ['부스 디자인', '사이니지·제작물', '상담존 설계', '현장 운영'],
    highlightMetric: 'INTERNATIONAL GREEN ENERGY EXPO',
  },
  {
    id: 'ex-korea-germany',
    zoneId: 'exhibition',
    title: '한-독 산림협력 50주년 기념 전시관',
    client: '국립산림과학원',
    year: '2024',
    summary: '50년의 국제 산림 협력 역사를 공간 스토리텔링으로 구현한 기념 전시관',
    description:
      '양국 50년 아카이브를 시간의 흐름에 따른 전시 동선으로 구성하고, 본 행사·제작물·기념품까지 일관된 브랜드 경험으로 완성했습니다.',
    scopes: ['전시관 기획', '아카이브 디자인', '현장 연출', '기념품 제작'],
    highlightMetric: '50TH ANNIVERSARY ARCHIVE',
  },
  {
    id: 'ce-jangyeongsil',
    zoneId: 'ceremony',
    title: '장영실함 잠수함 진수식',
    client: '한화오션',
    year: '2025',
    summary: 'K-국방 과학의 집약체 장영실함 진수식 기획·디자인·영상·현장 시스템 올인원 수행',
    description:
      '국가적 규모의 잠수함 진수식에서 압도적 오프닝 필름, 조선소 대형 시스템, VIP 의전 프로토콜, 공간 디자인 및 기념품 제작까지 전 과정을 오차 없이 총괄했습니다.',
    scopes: ['진수식 총괄 기획', '브랜딩·디자인', '오프닝 영상', '현장 시스템', 'VIP 의전'],
    highlightMetric: 'NATIONAL SUBMARINE LAUNCH',
  },
  {
    id: 'ce-defense-committee',
    zoneId: 'ceremony',
    title: '미래국방전략위원회 대통령 주관 국가행사',
    client: '국방부 / 청와대 주관',
    year: '2025',
    summary: '최고 수준 보안과 의전 정밀도가 요구된 대통령 주관 국방 전략 발표 행사',
    description:
      '행사 공간 디자인부터 발표·배포 자료, 홍보 영상, 현장 AV·보안 시스템, 케이터링 및 의전 서비스까지 최고위 국가행사 기준에 맞춰 완수했습니다.',
    scopes: ['국가행사 기획', '발표·배포자료', '홍보 영상', '현장 시스템', '의전·케이터링'],
    highlightMetric: 'PRESIDENTIAL PROTOCOL EVENT',
  },
  {
    id: 'ce-okpo-safety',
    zoneId: 'ceremony',
    title: '옥포 조선소 안전혁신선포식 (10개소 동시)',
    client: '한화오션',
    year: '2025',
    summary: '초대형 조선소 내 10개 거점을 실시간 연결한 전사 참여 안전혁신선포식',
    description:
      '광활한 조선소 현장 10곳에서 동시에 진행된 선포식의 중계 시스템, 무대 연출, 발표 자료, 홍보 영상을 통합 디렉팅했습니다.',
    scopes: ['10개소 동시 중계', '총괄 기획·운영', '발표자료 디자인', '영상 제작'],
    highlightMetric: '10-SITE SIMULTANEOUS LIVE',
  },
  {
    id: 'po-myprotein',
    zoneId: 'popup',
    title: '마이프로틴 신제품 론칭 팝업스토어',
    client: 'MYPROTEIN',
    year: '2025',
    summary: '글로벌 뉴트리션 브랜드 마이프로틴의 에너지를 공간 체험으로 옮긴 론칭 팝업',
    description:
      '시음·체험 동선과 임팩트 있는 비주얼 포토존, VMD 제작물을 유기적으로 결합해 방문객 참여와 SNS 확산을 이끌었습니다.',
    scopes: ['팝업 기획', '공간 디자인·VMD', '제작물', '현장 운영'],
    highlightMetric: 'PRODUCT LAUNCH POP-UP',
  },
  {
    id: 'po-cj-jari-ny',
    zoneId: 'popup',
    title: "CJ 제일제당 전통주 'Jari(자리)' 뉴욕 론칭",
    client: 'CJ 제일제당',
    year: '2025',
    summary: '뉴욕 현지 한식 다이닝과의 글로벌 콜라보레이션 론칭 비주얼 디렉팅',
    description:
      '뉴욕 미식 씬의 감도와 한국 전통주의 미학을 결합한 메인 포스터, 테이블 사이니지 및 현지 제작물 전반을 디자인·납품했습니다.',
    scopes: ['글로벌 론칭 디자인', '메인 포스터·키비주얼', '콜라보 제작물'],
    highlightMetric: 'NEW YORK COLLABORATION',
  },
  {
    id: 'po-sungrow-roadshow',
    zoneId: 'popup',
    title: '전국 순회 로드쇼 & 홍릉숲 봄꽃 축제',
    client: '선그로우 / 국립산림과학원',
    year: '2025',
    summary: '전국 거점을 찾아가는 이동형 로드쇼 캠페인 및 도심 숲 개방 야외 축제',
    description:
      '이동 설치에 최적화된 모듈형 공간 연출과 촬영·현장 이벤트를 결합해 고객 접점을 전국 단위로 확장했습니다.',
    scopes: ['로드쇼·축제 기획', '모듈형 연출', '촬영·영상', '현장 운영'],
    highlightMetric: 'NATIONWIDE ROADSHOW',
  },
  {
    id: 'co-est-30th',
    zoneId: 'corporate',
    title: '이스트소프트 창립 30주년 & EST PKO 세미나',
    client: '이스트소프트 (ESTsoft)',
    year: '2025',
    summary: '대한민국 1세대 AI·SW 기업 이스트소프트 30주년 기념식 및 파트너스 데이',
    description:
      '30년의 역사와 AI 비전을 무대·영상·기념품·프로그램 연출로 정교하게 엮어 임직원과 파트너사의 몰입도를 높였습니다.',
    scopes: ['기념식·세미나 기획', '무대·키비주얼', '기념품 제작', '현장 시스템'],
    highlightMetric: '30TH ANNIVERSARY & PKO',
  },
  {
    id: 'co-pearlabyss',
    zoneId: 'corporate',
    title: "펄어비스 패밀리데이 '오늘의 퀘스트' & 바캉스",
    client: '펄어비스 (Pearl Abyss)',
    year: '2025',
    summary: '사옥 전체를 테마파크로 바꾼 게임사 특화 임직원 가족 초청 사내 축제',
    description:
      '게임 퀘스트와 여름 바캉스 콘셉트로 사옥 공간 연출, 미션 체험 존, 디자인 제작물 및 현장 운영을 완벽히 수행했습니다.',
    scopes: ['테마 기획', '사옥 공간 변신', '체험·게임 운영', '제작물'],
    highlightMetric: 'IN-HOUSE FAMILY FESTIVAL',
  },
  {
    id: 'co-kakao-veolia',
    zoneId: 'corporate',
    title: '카카오 캠핑 워크샵 & 베올리아 25주년 · 골프대회',
    client: '카카오 / 베올리아 코리아',
    year: '2025',
    summary: '감성 캠핑 워크샵, 야외 전시 결합 25주년 기념행사, 프라이빗 샷건 골프대회',
    description:
      '기업 문화에 맞춘 야외 캠핑, 친환경 야외 전시관, VIP 친선 골프대회까지 모든 포맷의 프라이빗·기업 이벤트를 수행합니다.',
    scopes: ['맞춤형 기획', '야외 공간 연출', 'VIP 의전', '사진·영상 기록'],
    highlightMetric: 'CAMPING / 25TH / VIP GOLF',
  },
  {
    id: 'co-seminars',
    zoneId: 'corporate',
    title: 'Power Connect Day · RE100 세미나 · 전기공사협회',
    client: '선그로우 / 한국전기공사협회 / INSIGHTEC',
    year: '2025',
    summary: '글로벌 B2B 기술 세미나, AI 보안 포럼, 대규모 협회 중앙회 워크샵 통합 운영',
    description:
      '안정적인 중계·발표 시스템과 글로벌 내빈 의전, 대규모 인원 동선 통제로 비즈니스 성과를 만드는 전문 컨퍼런스를 실행합니다.',
    scopes: ['컨퍼런스 운영', '발표·AV 시스템', '글로벌 의전', '네트워킹 존'],
    highlightMetric: 'GLOBAL B2B CONFERENCES',
  },
  {
    id: 'st-proposal-system',
    zoneId: 'strategy',
    title: '대기업·국가기관 수주용 마스터 제안서 & PT 덱',
    client: '국방·에너지·IT 대기업 및 공공기관',
    year: '2025',
    summary: '실제 현장 실행력을 바탕으로 설득력을 완성하는 전략 기획서 및 입찰 PT 디자인',
    description:
      '500회 이상의 실전 수행 경험을 가진 기획자와 디자이너가 협업해 실행 가능한 논리 구조와 압도적 비주얼 밀도의 제안서를 완성합니다.',
    scopes: ['전략 스토리라인', '도식화·인포그래픽', '임원·VIP PT 덱', '배포 리포트'],
    highlightMetric: '500+ PROJECTS BACKED',
  },
  {
    id: 'st-branding-ije',
    zoneId: 'strategy',
    title: "브랜드 스토리텔링 & 통합 키비주얼 ('이제' 외)",
    client: '브랜드 파트너사 100+',
    year: '2025',
    summary: "전통주 '이제' 브랜드 스토리텔링부터 행사·캠페인 통합 BI 및 제작물 시스템",
    description:
      '단발성 그래픽을 넘어 공간·영상·기념품·디지털까지 하나의 언어로 관통하는 브랜드 경험(BX) 아이덴티티를 설계합니다.',
    scopes: ['브랜드 전략', 'BI·키비주얼', '패키지·기념품', '공간 적용 가이드'],
    highlightMetric: 'UNIFIED BRAND EXPERIENCE',
  },
  {
    id: 'fm-submarine-film',
    zoneId: 'film',
    title: '장영실함 진수식 압도적 오프닝 & 홍보 필름',
    client: '한화오션',
    year: '2025',
    summary: '초대형 현장 LED를 압도하는 시네마틱 오프닝 영상 및 국방 기술 홍보 필름',
    description:
      '진수식의 하이라이트 순간에 맞춰 사운드·타이포그래피·3D 모션·현장 촬영을 정교하게 결합한 대형 행사 대표 필름입니다.',
    scopes: ['기획·콘티', '시네마틱 촬영', '3D 모션그래픽', '초대형 LED 마스터링'],
    highlightMetric: 'CINEMATIC LAUNCH FILM',
  },
  {
    id: 'fm-expo-3d-motion',
    zoneId: 'film',
    title: '엑스포 3D 미디어월 모션 & 브랜드 유튜브 광고',
    client: '선그로우 / 국립산림과학원 외',
    year: '2025',
    summary: '박람회 시선을 사로잡는 3D 모션 콘텐츠 및 기관·브랜드 디지털 광고 영상',
    description:
      '전시 현장 대형 미디어월용 고대비 3D 모션부터 행사 이후 디지털 채널로 확산되는 유튜브·광고 필름까지 원스톱 제작합니다.',
    scopes: ['3D 모션·비주얼', '유튜브·광고 필름', '현장 스케치', '멀티포맷 납품'],
    highlightMetric: '3D MOTION & CAMPAIGN FILM',
  },
];
