import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUpRight, Box, Volume2, VolumeX } from 'lucide-react';
import {
  ArgosWorld3D,
  CustomModelSwap,
  DroneTelemetry,
  SlotStatus,
} from './components/ArgosWorld3D';
import { MuseumGallery } from './components/MuseumGallery';
import { ListModeView } from './components/ListModeView';
import { Minimap } from './components/Minimap';
import { ContactModal } from './components/ContactModal';
import { GlbTesterPanel } from './components/GlbTesterPanel';
import { ZONES, ZoneId } from './data/argosData';
import { MODEL_MANIFEST, ModelSlotId } from './data/modelManifest';
import { ambientSound } from './utils/ambientSound';

const INITIAL_SLOT_STATUSES = Object.fromEntries(
  (Object.keys(MODEL_MANIFEST) as ModelSlotId[]).map((id) => [
    id,
    { status: 'loading', source: MODEL_MANIFEST[id].url },
  ])
) as Record<ModelSlotId, SlotStatus>;

export function App() {
  const [worldReady, setWorldReady] = useState(false);
  const [activeZone, setActiveZone] = useState<ZoneId | null>(null);
  const [nearbyZone, setNearbyZone] = useState<ZoneId | null>(null);
  const [listMode, setListMode] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [glbPanelOpen, setGlbPanelOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState<string | undefined>(undefined);
  const [soundOn, setSoundOn] = useState(false);
  const [showControlHint, setShowControlHint] = useState(true);
  const [slotStatuses, setSlotStatuses] =
    useState<Record<ModelSlotId, SlotStatus>>(INITIAL_SLOT_STATUSES);
  const [customModelSwap, setCustomModelSwap] = useState<CustomModelSwap | null>(null);
  const [flyToRequest, setFlyToRequest] = useState<{
    zoneId: ZoneId;
    autoEnter: boolean;
    nonce: number;
  } | null>(null);
  const [telemetry, setTelemetry] = useState<DroneTelemetry>({
    x: 0,
    z: 14.5,
    heading: 0,
    speed: 0,
    boosting: false,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (contactOpen) setContactOpen(false);
        else if (glbPanelOpen) setGlbPanelOpen(false);
        else if (activeZone) setActiveZone(null);
        else if (listMode) setListMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contactOpen, glbPanelOpen, activeZone, listMode]);

  const handleReady = useCallback(() => {
    setWorldReady(true);
  }, []);

  const handleEnterZone = useCallback((zoneId: ZoneId) => {
    ambientSound.playTone(540);
    setGlbPanelOpen(false);
    setActiveZone(zoneId);
  }, []);

  const handleOpenContact = useCallback((preset?: string) => {
    ambientSound.playTone(620);
    setContactTopic(preset);
    setContactOpen(true);
  }, []);

  const handleFlyTo = useCallback((zoneId: ZoneId, autoEnter = false) => {
    ambientSound.playTone(440);
    setActiveZone(null);
    setListMode(false);
    setShowControlHint(false);
    setFlyToRequest({ zoneId, autoEnter, nonce: Date.now() });
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = ambientSound.toggle();
    setSoundOn(next);
  }, []);

  const handleUserInteracted = useCallback(() => {
    setShowControlHint(false);
  }, []);

  const handleSlotStatusChange = useCallback((slotId: ModelSlotId, info: SlotStatus) => {
    setSlotStatuses((prev) => ({ ...prev, [slotId]: info }));
  }, []);

  const handleSwapModel = useCallback(
    (slotId: ModelSlotId, objectUrl: string, fileName: string) => {
      ambientSound.playTone(580);
      setCustomModelSwap({ slotId, objectUrl, fileName, nonce: Date.now() });
    },
    []
  );

  const handleResetSlot = useCallback((slotId: ModelSlotId) => {
    const config = MODEL_MANIFEST[slotId];
    setCustomModelSwap({
      slotId,
      objectUrl: config.url,
      fileName: config.url,
      nonce: Date.now(),
    });
  }, []);

  const nearbyZoneObj = nearbyZone ? ZONES.find((z) => z.id === nearbyZone) : null;
  const loadedCount = Object.values(slotStatuses).filter((s) => s.status === 'loaded').length;
  const totalSlots = Object.keys(MODEL_MANIFEST).length;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050608] text-white">
      {/* 3D Nocturnal Metropolis with Live GLB Slot Loader */}
      <ArgosWorld3D
        activeZone={activeZone}
        flyToRequest={flyToRequest}
        customModelSwap={customModelSwap}
        paused={listMode || contactOpen}
        onEnterZone={handleEnterZone}
        onNearbyZoneChange={setNearbyZone}
        onTelemetry={setTelemetry}
        onSlotStatusChange={handleSlotStatusChange}
        onUserInteracted={handleUserInteracted}
        onReady={handleReady}
      />

      {/* Ultra-Fast Minimal Preloader Curtain */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 bg-[#050608] flex flex-col items-center justify-center transition-opacity duration-700 ${
          worldReady ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="font-display text-6xl tracking-[0.28em] text-white">ARGOS</div>
        <div className="mt-3 font-mono text-[10px] tracking-[0.35em] text-[#B8FF1A]">
          IDEAS INTO EXPERIENCE
        </div>
      </div>

      {/* Ultra-Minimal Editorial Top Chrome */}
      {!listMode && (
        <header className="pointer-events-none fixed top-0 inset-x-0 z-30 flex items-center justify-between px-6 sm:px-10 py-6">
          <button
            onClick={() => handleFlyTo('hub', true)}
            className="pointer-events-auto group flex items-baseline gap-3 text-left"
          >
            <span className="font-display text-3xl sm:text-4xl leading-none tracking-[0.16em] text-white group-hover:text-[#B8FF1A] transition">
              ARGOS
            </span>
            <span className="hidden sm:inline font-mono text-[10px] tracking-[0.24em] text-white/45">
              NEW ERA // 500+
            </span>
          </button>

          {!activeZone && (
            <div className="pointer-events-auto flex items-center gap-4 sm:gap-6 font-mono text-[11px] tracking-[0.16em]">
              <button
                onClick={() => setGlbPanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 transition ${
                  glbPanelOpen ? 'text-[#B8FF1A]' : 'text-white/65 hover:text-[#B8FF1A]'
                }`}
                title="GLB 모델 실시간 교체 테스트"
              >
                <Box className="w-3.5 h-3.5" />
                <span>
                  GLB ({loadedCount}/{totalSlots})
                </span>
              </button>

              <button
                onClick={handleToggleSound}
                className="hidden sm:inline-flex items-center gap-1.5 text-white/55 hover:text-white transition"
                title="앰비언트 사운드 토글"
              >
                {soundOn ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#B8FF1A]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{soundOn ? 'SOUND ON' : 'SOUND OFF'}</span>
              </button>

              <button
                onClick={() => setListMode(true)}
                className="text-white/70 hover:text-[#B8FF1A] transition"
              >
                INDEX
              </button>

              <button
                onClick={() => handleOpenContact('올인원 프로젝트 문의')}
                className="inline-flex items-center gap-1 pb-0.5 border-b border-[#B8FF1A] text-[#B8FF1A] hover:text-white hover:border-white transition"
              >
                <span>INQUIRE</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </header>
      )}

      {/* Subtle Initial Flight Hint */}
      {!activeZone && !listMode && !nearbyZoneObj && !glbPanelOpen && (
        <div
          className={`pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-700 ${
            showControlHint ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-white/60 bg-[#050608]/55 backdrop-blur-sm px-4 py-1.5 border border-white/10 whitespace-nowrap">
            WASD / CLICK TO FLY &nbsp;·&nbsp; DRAG TO ORBIT &nbsp;·&nbsp; SHIFT BOOST &nbsp;·&nbsp; CLICK BUILDING TO ENTER
          </div>
        </div>
      )}

      {/* Minimalist Proximity Enter Prompt */}
      {!activeZone && !listMode && !glbPanelOpen && nearbyZoneObj && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30">
          <button
            onClick={() => handleEnterZone(nearbyZoneObj.id)}
            className="group flex items-center gap-4 px-5 py-3 bg-[#050608]/85 backdrop-blur-xl border transition-all duration-300 hover:bg-[#0D1017]"
            style={{ borderColor: nearbyZoneObj.color }}
          >
            <span
              className="font-mono text-xs font-bold px-2 py-0.5 text-black"
              style={{ backgroundColor: nearbyZoneObj.color }}
            >
              E
            </span>
            <div className="text-left">
              <div
                className="font-mono text-[10px] tracking-[0.2em]"
                style={{ color: nearbyZoneObj.color }}
              >
                ENTER {nearbyZoneObj.code}
              </div>
              <div className="text-sm font-semibold text-white">{nearbyZoneObj.titleKo}</div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-white/60 group-hover:text-white transition" />
          </button>
        </div>
      )}

      {/* Bottom Minimal District Index + Crosshair Radar */}
      {!activeZone && !listMode && (
        <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 flex items-end justify-between px-6 sm:px-10 py-6 gap-4">
          <nav
            aria-label="ARGOS Districts"
            className="pointer-events-auto flex items-center gap-4 sm:gap-5 overflow-x-auto max-w-full argos-scroll pb-1"
          >
            {ZONES.map((z) => {
              const isNear = nearbyZone === z.id;
              return (
                <button
                  key={z.id}
                  onClick={() => handleFlyTo(z.id, true)}
                  className={`group shrink-0 flex items-baseline gap-1.5 pb-1 border-b transition-all ${
                    isNear
                      ? 'text-white border-[#B8FF1A]'
                      : 'text-white/50 border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  <span
                    className="font-mono text-[10px]"
                    style={{ color: isNear ? z.color : undefined }}
                  >
                    {z.index}
                  </span>
                  <span className="text-xs font-medium tracking-tight">{z.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {!glbPanelOpen && (
            <div className="pointer-events-auto shrink-0">
              <Minimap
                telemetry={telemetry}
                nearbyZone={nearbyZone}
                onSelectZone={(id) => handleFlyTo(id, false)}
              />
            </div>
          )}
        </div>
      )}

      {/* Live GLB Tester Panel */}
      {glbPanelOpen && !activeZone && !listMode && (
        <GlbTesterPanel
          slotStatuses={slotStatuses}
          onSwapModel={handleSwapModel}
          onResetSlot={handleResetSlot}
          onClose={() => setGlbPanelOpen(false)}
        />
      )}

      {/* Live-3D Split Editorial Gallery Curtain */}
      {activeZone && (
        <MuseumGallery
          zoneId={activeZone}
          onClose={() => setActiveZone(null)}
          onNavigateZone={(nextId) => {
            ambientSound.playTone(540);
            setActiveZone(nextId);
            setFlyToRequest({ zoneId: nextId, autoEnter: false, nonce: Date.now() });
          }}
          onOpenContact={handleOpenContact}
        />
      )}

      {/* Classic Editorial Index Mode */}
      {listMode && (
        <ListModeView
          onBackTo3D={() => setListMode(false)}
          onJumpTo3DZone={(id) => handleFlyTo(id, true)}
          onOpenContact={handleOpenContact}
        />
      )}

      {/* Minimal Project Inquiry Modal */}
      {contactOpen && (
        <ContactModal
          presetTopic={contactTopic}
          onClose={() => setContactOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
