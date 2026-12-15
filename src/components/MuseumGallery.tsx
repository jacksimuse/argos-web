import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { ARGOS_BRAND, ZONES, ZoneId } from '../data/argosData';
import { featured } from '../data/featured';
import { Interior } from './Interior';

interface MuseumGalleryProps {
  zoneId: ZoneId;
  blocked: boolean;
  onClose: () => void;
  onNavigateZone: (zoneId: ZoneId) => void;
  onOpenContact: (presetTopic?: string) => void;
}

export function MuseumGallery({
  zoneId,
  blocked,
  onClose,
  onNavigateZone,
  onOpenContact,
}: MuseumGalleryProps) {
  const [index, select] = useState(0);
  const [details, setDetails] = useState(false);
  const zone = ZONES.find((z) => z.id === zoneId)!;
  const hub = zoneId === 'hub';
  const districts = ZONES.slice(1);
  const items = useMemo(
    () =>
      zone.id === 'hub'
        ? ZONES.slice(1).map((z) => ({
            title: z.titleKo,
            client: z.titleEn,
            year: z.code,
            color: z.color,
            summary: z.subtitle,
          }))
        : featured[zone.id].map((p) => ({ ...p, year: zone.code, color: zone.color })),
    [zone],
  );
  const item = items[index];
  const active = hub ? districts[index] : zone;
  const project = zoneId === 'hub' ? undefined : featured[zoneId][index];
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (blocked || (e.target instanceof HTMLSelectElement && e.key.startsWith('Arrow'))) return;
      if (e.key === 'Escape' && details) {
        e.stopImmediatePropagation();
        setDetails(false);
      }
      if (e.key === 'ArrowRight') select((i) => Math.min(items.length - 1, i + 1));
      if (e.key === 'ArrowLeft') select((i) => Math.max(0, i - 1));
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [blocked, details, items.length]);
  return (
    <section
      className="fixed inset-0 z-40 flex flex-col bg-[#080b11] text-white"
      aria-label={zone.titleKo}
    >
      <header className="flex items-center justify-between px-4 sm:px-9 py-3 border-b border-white/15 gap-2">
        <div className="flex items-center gap-4">
          <span className="font-display text-3xl tracking-widest hidden sm:block">ARGOS</span>
          <select
            aria-label="전시관 선택"
            value={zoneId}
            onChange={(e) => onNavigateZone(e.target.value as ZoneId)}
            className="bg-[#080b11] text-sm py-2 max-w-[56vw]"
            style={{ color: zone.color }}
          >
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.index}　{z.shortLabel}
              </option>
            ))}
          </select>
        </div>
        <button onClick={onClose} className="flex items-center gap-2 text-sm py-2">
          <ArrowLeft size={16} />
          도시로 나가기
        </button>
      </header>
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <Interior zone={zone} items={items} index={index} onSelect={select} />
        <div className="absolute bottom-3 inset-x-0 text-center pointer-events-none">
          <span className="text-xs text-white/75 bg-black/60 px-3 py-1.5">드래그 또는 ← → 로 이동</span>
        </div>
      </div>
      <footer className="px-5 sm:px-10 pt-4 pb-16 sm:pt-6 border-t border-white/20 max-h-[47dvh] overflow-auto">
        <div className="flex items-center gap-4 mb-3">
          <span className="text-xs font-mono tracking-widest" style={{ color: item.color }}>
            {zone.code}　/　0{index + 1} — 0{items.length}
          </span>
          <div className="flex flex-1 gap-1">
            {items.map((p, i) => (
              <button
                key={p.title}
                aria-label={p.title}
                aria-current={i === index}
                onClick={() => select(i)}
                className="flex-1 py-3"
              >
                <span
                  className="block h-[2px]"
                  style={{ background: i === index ? item.color : '#394151' }}
                />
              </button>
            ))}
          </div>
          <button
            aria-label="이전 전시"
            disabled={!index}
            className="disabled:opacity-25 p-1"
            onClick={() => select(index - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="다음 전시"
            disabled={index === items.length - 1}
            className="disabled:opacity-25 p-1"
            onClick={() => select(index + 1)}
          >
            <ArrowRight />
          </button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div aria-live="polite">
            <h2 className="font-semibold text-lg sm:text-2xl tracking-tight">{item.title}</h2>
            <p className="text-xs sm:text-sm text-white/65 mt-1.5">{item.summary}</p>
          </div>
          <button
            className="shrink-0 px-5 py-3 text-sm font-bold text-black flex items-center justify-center gap-4"
            style={{ background: item.color }}
            onClick={() => (hub ? onNavigateZone(active.id) : setDetails(true))}
          >
            {hub ? '전시관 입장' : '작품 해설'} <ArrowUpRight size={17} />
          </button>
        </div>
        {hub && <p className="text-xs text-white/60 mt-3">{ARGOS_BRAND.subCopy}</p>}
      </footer>
      {details && project && (
        <div className="absolute inset-0 bg-black/45 flex justify-end" onClick={() => setDetails(false)}>
          <aside
            key={index}
            className="bg-[#0c1018] w-full max-w-md overflow-auto p-7 space-y-6 animate-reveal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center text-sm" style={{ color: item.color }}>
              {zone.titleKo}
              <button autoFocus aria-label="해설 닫기" onClick={() => setDetails(false)}>
                <X />
              </button>
            </div>
            <p className="text-xs font-mono">
              {item.year}　/　{item.client}
            </p>
            <h2 className="text-2xl font-bold">{item.title}</h2>
            {project.imageUrl && <img src={project.imageUrl} alt={item.title} />}
            <p className="text-white/80 leading-7">{project.description}</p>
            <p className="font-mono text-xs" style={{ color: item.color }}>
              <a href="https://agencyargos.com/" target="_blank" rel="noreferrer">
                사진 출처 · ARGOS WORK ↗
              </a>
            </p>
            <h3 className="border-t border-white/20 pt-5">프로젝트 수행 범위</h3>
            <p className="text-sm text-white/70 leading-7">{project.scopes.join(' · ')}</p>
            <h3>{zone.shortLabel} 주요 서비스</h3>
            <ul className="text-sm text-white/70 space-y-2">
              {zone.capabilities.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <button
              className="px-5 py-3 text-black font-semibold"
              style={{ background: item.color }}
              onClick={() => onOpenContact(zone.titleKo + ' — ' + item.title)}
            >
              프로젝트 문의
            </button>
          </aside>
        </div>
      )}
    </section>
  );
}
