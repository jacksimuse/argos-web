import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ARGOS_BRAND, PROJECTS, ZONES, ZoneId } from '../data/argosData';

interface ListModeViewProps {
  onBackTo3D: () => void;
  onJumpTo3DZone: (zoneId: ZoneId) => void;
  onOpenContact: (presetTopic?: string) => void;
}

export const ListModeView: React.FC<ListModeViewProps> = ({
  onBackTo3D,
  onJumpTo3DZone,
  onOpenContact,
}) => {
  const [filter, setFilter] = useState<'all' | Exclude<ZoneId, 'hub'>>('all');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const workZones = ZONES.filter((z) => z.id !== 'hub');
  const filtered = filter === 'all' ? PROJECTS : PROJECTS.filter((p) => p.zoneId === filter);

  useEffect(() => {
    let lenis: Lenis | null = null;
    let rafId = 0;
    if (wrapperRef.current && contentRef.current) {
      lenis = new Lenis({
        wrapper: wrapperRef.current,
        content: contentRef.current,
        lerp: 0.09,
        smoothWheel: true,
      });
      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.index-row',
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.035, ease: 'power3.out' }
      );
    }, wrapperRef);

    return () => {
      ctx.revert();
      cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, [filter]);

  return (
    <div
      ref={wrapperRef}
      className="fixed inset-0 z-40 bg-[#050608]/95 backdrop-blur-2xl overflow-y-auto argos-scroll"
    >
      <div ref={contentRef}>
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 sm:px-10 py-5 bg-[#050608]/90 backdrop-blur-md border-b border-white/10">
        <div className="flex items-baseline gap-4">
          <span className="font-display text-3xl tracking-[0.14em] text-white">ARGOS</span>
          <span className="hidden sm:inline font-mono text-[11px] tracking-[0.2em] text-white/45">
            ARCHIVE INDEX // 2020—2026
          </span>
        </div>
        <div className="flex items-center gap-6 font-mono text-xs tracking-[0.16em]">
          <button
            onClick={onBackTo3D}
            className="text-white/65 hover:text-[#B8FF1A] transition"
          >
            ← 3D WORLD
          </button>
          <button
            onClick={() => onOpenContact('올인원 프로젝트 문의')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#B8FF1A] text-black font-bold hover:brightness-110 transition"
          >
            <span>INQUIRE</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 sm:px-10 py-14 space-y-14">
        {/* Editorial Intro */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-white/10">
          <div className="lg:col-span-8">
            <div className="font-mono text-[11px] tracking-[0.22em] text-[#B8FF1A] mb-3">
              ALL-IN-ONE CREATIVE AGENCY
            </div>
            <h1 className="font-display text-5xl sm:text-7xl tracking-wide leading-[0.95] text-white mb-4">
              {ARGOS_BRAND.taglineEn}
            </h1>
            <p className="text-base sm:text-lg text-white/75 mb-2 font-medium">
              {ARGOS_BRAND.taglineKo}
            </p>
            <p className="text-sm text-white/55 max-w-2xl leading-relaxed">
              {ARGOS_BRAND.subCopy}
            </p>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 gap-px bg-white/10 border border-white/10 self-end">
            {ARGOS_BRAND.stats.map((s) => (
              <div key={s.label} className="bg-[#080A0F] p-4">
                <div className="font-display text-3xl text-white">{s.value}</div>
                <div className="font-mono text-[10px] tracking-[0.16em] text-white/45 mt-1">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Minimal Category Tabs */}
        <section>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-5 border-b border-white/10 font-mono text-xs tracking-wider">
            <button
              onClick={() => setFilter('all')}
              className={`pb-1 border-b-2 transition ${
                filter === 'all'
                  ? 'text-[#B8FF1A] border-[#B8FF1A]'
                  : 'text-white/50 border-transparent hover:text-white'
              }`}
            >
              ALL ({PROJECTS.length})
            </button>
            {workZones.map((z) => (
              <button
                key={z.id}
                onClick={() => setFilter(z.id as Exclude<ZoneId, 'hub'>)}
                className={`pb-1 border-b-2 transition flex items-center gap-2 ${
                  filter === z.id
                    ? 'text-white border-white'
                    : 'text-white/50 border-transparent hover:text-white'
                }`}
              >
                <span className="text-[10px]" style={{ color: z.color }}>
                  {z.index}
                </span>
                <span>{z.shortLabel}</span>
              </button>
            ))}
          </div>

          {/* Swiss Typographic Archive Table */}
          <div className="divide-y divide-white/10">
            {filtered.map((project, idx) => {
              const zone = ZONES.find((z) => z.id === project.zoneId)!;
              return (
                <div
                  key={project.id}
                  className="index-row group py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start hover:bg-white/[0.02] transition px-2 -mx-2"
                >
                  <div className="md:col-span-2 font-mono text-xs flex items-center gap-2">
                    <span className="text-white/35">{String(idx + 1).padStart(2, '0')}</span>
                    <span style={{ color: zone.color }}>{zone.shortLabel}</span>
                  </div>

                  <div className="md:col-span-5">
                    <h3 className="text-lg font-semibold text-white group-hover:text-[#B8FF1A] transition mb-1">
                      {project.title}
                    </h3>
                    <div className="font-mono text-[11px] text-white/45 mb-2">
                      {project.client} · {project.year}
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">{project.summary}</p>
                  </div>

                  <div className="md:col-span-3 flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[11px] text-white/45">
                    {project.scopes.slice(0, 4).map((s) => (
                      <span key={s}>#{s}</span>
                    ))}
                  </div>

                  <div className="md:col-span-2 flex md:flex-col items-end justify-between gap-2 font-mono text-[11px]">
                    <button
                      onClick={() => onJumpTo3DZone(zone.id)}
                      className="text-white/55 hover:text-[#B8FF1A] transition"
                    >
                      3D VIEW →
                    </button>
                    <button
                      onClick={() => onOpenContact(`${zone.titleKo} — ${project.title}`)}
                      className="inline-flex items-center gap-1 text-white hover:text-[#B8FF1A] transition"
                    >
                      <span>INQUIRE</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <footer className="pt-8 pb-12 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-4 font-mono text-[11px] text-white/45">
          <div>
            ARGOS // {ARGOS_BRAND.contact.location} // {ARGOS_BRAND.contact.email}
          </div>
          <div className="flex gap-5">
            <a href={ARGOS_BRAND.contact.website} target="_blank" rel="noreferrer" className="hover:text-white">
              AGENCYARGOS.COM ↗
            </a>
            <a href={ARGOS_BRAND.contact.blog} target="_blank" rel="noreferrer" className="hover:text-white">
              NAVER BLOG ↗
            </a>
          </div>
        </footer>
      </main>
      </div>
    </div>
  );
};
