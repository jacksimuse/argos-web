import React, { useRef, useState } from 'react';
import { Box, Check, RotateCcw, Upload, X } from 'lucide-react';
import { MODEL_MANIFEST, ModelSlotId } from '../data/modelManifest';
import { SlotStatus } from './ArgosWorld3D';

interface GlbTesterPanelProps {
  slotStatuses: Record<ModelSlotId, SlotStatus>;
  onSwapModel: (slotId: ModelSlotId, objectUrl: string, fileName: string) => void;
  onResetSlot: (slotId: ModelSlotId) => void;
  onClose: () => void;
}

export const GlbTesterPanel: React.FC<GlbTesterPanelProps> = ({
  slotStatuses,
  onSwapModel,
  onResetSlot,
  onClose,
}) => {
  const [dragOverSlot, setDragOverSlot] = useState<ModelSlotId | null>(null);
  const inputRefs = useRef<Partial<Record<ModelSlotId, HTMLInputElement | null>>>({});

  const slots = Object.values(MODEL_MANIFEST);

  const handleFile = (slotId: ModelSlotId, file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb') && !file.name.toLowerCase().endsWith('.gltf')) {
      alert('.glb 또는 .gltf 파일만 지원합니다.');
      return;
    }
    const url = URL.createObjectURL(file);
    onSwapModel(slotId, url, file.name);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex justify-end">
      <div
        onClick={onClose}
        className="pointer-events-auto hidden md:block flex-1 cursor-pointer"
      />
      <aside className="pointer-events-auto w-full md:w-[430px] h-full bg-[#06080C]/92 backdrop-blur-2xl border-l border-white/15 flex flex-col animate-reveal">
        <div className="h-[2px] bg-gradient-to-r from-[#B8FF1A] to-transparent" />
        <header className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div>
            <div className="font-mono text-[10px] tracking-[0.2em] text-[#B8FF1A]">
              GLB ASSET LOADER // LIVE TEST
            </div>
            <h2 className="text-base font-semibold text-white mt-0.5">
              3D 모델 (.glb) 실시간 교체 테스트
            </h2>
          </div>
          <button onClick={onClose} className="text-white/50 hover:text-white transition">
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="px-6 py-4 border-b border-white/10 bg-white/[0.02] text-xs text-white/65 leading-relaxed">
          Tripo3D · Meshy · SketchUp · Spline · Poly Haven에서 받은{' '}
          <span className="text-white font-mono">.glb</span> 파일을 아래 슬롯에{' '}
          <strong className="text-[#B8FF1A]">드래그&드롭</strong>하거나 업로드하면 크기·높이가
          자동 보정되어 3D 월드에 즉시 반영됩니다.
          <div className="mt-1.5 font-mono text-[10px] text-white/45">
            영구 반영: public/models/&lt;slot&gt;.glb 교체
          </div>
        </div>

        <div className="flex-1 overflow-y-auto argos-scroll divide-y divide-white/10 px-6">
          {slots.map((slot) => {
            const st = slotStatuses[slot.id] ?? { status: 'loading', source: slot.url };
            const isOver = dragOverSlot === slot.id;
            const isCustom = !st.source.startsWith('/models/');

            return (
              <div
                key={slot.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverSlot(slot.id);
                }}
                onDragLeave={() => setDragOverSlot(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverSlot(null);
                  handleFile(slot.id, e.dataTransfer.files?.[0]);
                }}
                className={`py-4 transition-colors ${
                  isOver ? 'bg-[#B8FF1A]/10 -mx-3 px-3' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Box className="w-3.5 h-3.5 text-[#B8FF1A] shrink-0" />
                      <span className="text-sm font-medium text-white truncate">{slot.label}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1 font-mono text-[10px]">
                      {st.status === 'loaded' && (
                        <span className="inline-flex items-center gap-1 text-[#B8FF1A]">
                          <Check className="w-3 h-3" /> LOADED
                        </span>
                      )}
                      {st.status === 'loading' && (
                        <span className="text-amber-300">LOADING...</span>
                      )}
                      {st.status === 'error' && (
                        <span className="text-rose-400">ERROR</span>
                      )}
                      <span className="text-white/40 truncate">{st.source}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCustom && (
                      <button
                        onClick={() => onResetSlot(slot.id)}
                        className="p-2 border border-white/15 text-white/60 hover:text-white hover:border-white/40 transition"
                        title="기본 모델로 복원"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => inputRefs.current[slot.id]?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/20 hover:border-[#B8FF1A] text-[11px] font-mono text-white/85 hover:text-[#B8FF1A] transition"
                    >
                      <Upload className="w-3 h-3" />
                      <span>GLB</span>
                    </button>
                    <input
                      ref={(el) => {
                        inputRefs.current[slot.id] = el;
                      }}
                      type="file"
                      accept=".glb,.gltf"
                      className="hidden"
                      onChange={(e) => {
                        handleFile(slot.id, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <footer className="px-6 py-4 border-t border-white/10 font-mono text-[10px] text-white/45 flex items-center justify-between">
          <span>DRACO + MESHOPT READY</span>
          <span>AUTO-FIT NORMALIZER ON</span>
        </footer>
      </aside>
    </div>
  );
};
