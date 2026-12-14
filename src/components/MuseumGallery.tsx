import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { ARGOS_BRAND, PROJECTS, ProjectItem, ZONES, ZoneId } from '../data/argosData';

interface MuseumGalleryProps {
  zoneId: ZoneId;
  onClose: () => void;
  onNavigateZone: (zoneId: ZoneId) => void;
  onOpenContact: (presetTopic?: string) => void;
}

export const MuseumGallery: React.FC<MuseumGalleryProps> = ({
  zoneId,
  onClose,
  onNavigateZone,
  onOpenContact,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const asideRef = useRef<HTMLElement>(null);
  const scrollWrapperRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  const zone = ZONES.find((z) => z.id === zoneId)!;
  const zoneProjects = PROJECTS.filter((p) => p.zoneId === zoneId);
  const currentIdx = ZONES.findIndex((z) => z.id === zoneId);
  const prevZone = ZONES[(currentIdx - 1 + ZONES.length) % ZONES.length];
  const nextZone = ZONES[(currentIdx + 1) % ZONES.length];

  // GSAP choreographed slide-in & staggered typography + Lenis smooth scroll
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        asideRef.current,
        { x: 48, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.65, ease: 'expo.out' }
      );
      gsap.fromTo(
        '.gsap-stagger',
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out', delay: 0.1 }
      );
    }, asideRef);

    let lenis: Lenis | null = null;
    let rafId = 0;
    if (scrollWrapperRef.current && scrollContentRef.current) {
      lenis = new Lenis({
        wrapper: scrollWrapperRef.current,
        content: scrollContentRef.current,
        lerp: 0.1,
        smoothWheel: true,
      });
      const raf = (time: number) => {
        lenis?.raf(time);
        rafId = requestAnimationFrame(raf);
      };
      rafId = requestAnimationFrame(raf);
    }

    return () => {
      ctx.revert();
      cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, [zoneId]);

  const handleToggleProject = (item: ProjectItem) => {
    setExpandedId((prev) => (prev === item.id ? null : item.id));
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex justify-end">
      {/* Left side remains transparent so the live 3D landmark & glowing billboard breathe! */}
      <div
        onClick={onClose}
        className="pointer-events-auto hidden lg:block flex-1 cursor-pointer"
        title="클릭하여 3D 월드로 돌아가기"
      />

      {/* Razor-sharp Samsy/Editorial Right Curtain */}
      <aside
        ref={asideRef}
        key={zoneId}
        className="pointer-events-auto relative w-full lg:w-[540px] xl:w-[600px] h-full bg-[#06080C]/88 backdrop-blur-2xl border-l border-white/10 flex flex-col"
      >
        {/* Hairline accent bar on top */}
        <div
          className="h-[2px] w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${zone.color}, transparent 85%)`,
          }}
        />

        {/* Editorial Top Controls */}
        <header className="flex items-center justify-between px-6 sm:px-8 py-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.18em]">
            <span style={{ color: zone.color }}>{zone.code}</span>
            <span className="text-white/25">/</span>
            <span className="text-white/60">{zone.architectureTag}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setExpandedId(null);
                  onNavigateZone(prevZone.id);
                }}
                className="p-1.5 text-white/50 hover:text-white transition"
                title={`이전: ${prevZone.shortLabel}`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setExpandedId(null);
                  onNavigateZone(nextZone.id);
                }}
                className="p-1.5 text-white/50 hover:text-white transition"
                title={`다음: ${nextZone.shortLabel}`}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={onClose}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-widest text-white/60 hover:text-white transition"
            >
              <span>ESC</span>
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Editorial Showcase (Lenis momentum scroll) */}
        <div ref={scrollWrapperRef} className="flex-1 overflow-y-auto argos-scroll">
          <div ref={scrollContentRef} className="px-6 sm:px-8 py-8 space-y-8">
          {/* Monumental Title Block */}
          <div className="gsap-stagger">
            <div className="font-display text-5xl sm:text-6xl leading-[0.92] tracking-wide text-white mb-3">
              {zone.titleEn}
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold text-white/95 mb-3">
              {zone.titleKo}
            </h1>
            <p className="text-sm text-white/60 leading-relaxed">{zone.subtitle}</p>
          </div>

          {/* Capabilities Hairline List */}
          <div className="gsap-stagger grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 py-5 border-y border-white/10">
            {zone.capabilities.map((cap, i) => (
              <div key={cap} className="flex items-baseline gap-2.5 text-xs text-white/75">
                <span className="font-mono text-[10px]" style={{ color: zone.color }}>
                  0{i + 1}
                </span>
                <span>{cap}</span>
              </div>
            ))}
          </div>

          {zoneId === 'hub' ? (
            /* HUB Editorial Content */
            <div className="space-y-8 animate-reveal-delay-2">
              <div className="grid grid-cols-2 gap-px bg-white/10 border border-white/10">
                {ARGOS_BRAND.stats.map((s) => (
                  <div key={s.label} className="bg-[#080A0F] p-5">
                    <div className="font-display text-4xl text-white tracking-wide">{s.value}</div>
                    <div className="font-mono text-[10px] tracking-[0.18em] text-[#B8FF1A] mt-1">
                      {s.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="font-mono text-[10px] tracking-[0.2em] text-white/40">
                  EXPLORE 06 DISTRICTS
                </div>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {ZONES.filter((z) => z.id !== 'hub').map((z) => (
                    <button
                      key={z.id}
                      onClick={() => onNavigateZone(z.id)}
                      className="group w-full py-3.5 flex items-center justify-between text-left hover:pl-2 transition-all"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-xs" style={{ color: z.color }}>
                          {z.index}
                        </span>
                        <span className="text-sm font-medium text-white/90 group-hover:text-white">
                          {z.titleKo}
                        </span>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-white/30 group-hover:text-white transition" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Editorial Project Archive List */
            <div className="space-y-1 animate-reveal-delay-2">
              <div className="flex items-center justify-between pb-3 font-mono text-[10px] tracking-[0.2em] text-white/40">
                <span>SELECTED ARCHIVE ({zoneProjects.length})</span>
                <span>CLICK TO INSPECT</span>
              </div>

              <div className="divide-y divide-white/10 border-y border-white/10">
                {zoneProjects.map((project, idx) => {
                  const isOpen = expandedId === project.id || (expandedId === null && idx === 0);
                  return (
                    <article key={project.id} className="py-5">
                      <button
                        onClick={() => handleToggleProject(project)}
                        className="w-full text-left group"
                      >
                        <div className="flex items-center justify-between font-mono text-[11px] mb-1.5">
                          <span className="text-white/45 tracking-wider">
                            {String(idx + 1).padStart(2, '0')} // {project.client}
                          </span>
                          <span className="text-white/40">{project.year}</span>
                        </div>
                        <div className="flex items-start justify-between gap-4">
                          <h2 className="text-lg font-semibold text-white group-hover:text-[#B8FF1A] transition leading-snug">
                            {project.title}
                          </h2>
                          <span
                            className="font-mono text-xs shrink-0 mt-1 transition-transform duration-300"
                            style={{ color: zone.color }}
                          >
                            {isOpen ? '—' : '+'}
                          </span>
                        </div>
                      </button>

                      {/* Smooth expanded project detail */}
                      {isOpen && (
                        <div className="mt-4 space-y-4 animate-reveal">
                          {project.imageUrl && (
                            <div className="aspect-[16/9] w-full overflow-hidden border border-white/10 bg-black">
                              <img
                                src={project.imageUrl}
                                alt={project.title}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          {project.highlightMetric && (
                            <div
                              className="font-mono text-[11px] tracking-[0.14em]"
                              style={{ color: zone.color }}
                            >
                              {project.highlightMetric}
                            </div>
                          )}

                          <p className="text-sm text-white/70 leading-relaxed">
                            {project.description}
                          </p>

                          <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-1">
                            {project.scopes.map((scope) => (
                              <span
                                key={scope}
                                className="font-mono text-[11px] text-white/50"
                              >
                                #{scope}
                              </span>
                            ))}
                          </div>

                          <div className="pt-2">
                            <button
                              onClick={() => onOpenContact(`${zone.titleKo} — ${project.title}`)}
                              className="inline-flex items-center gap-1.5 font-mono text-xs tracking-wider pb-0.5 border-b transition hover:opacity-80"
                              style={{ color: zone.color, borderColor: zone.color }}
                            >
                              <span>유사 프로젝트 문의</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Sticky Minimal Footer Action */}
        <footer className="px-6 sm:px-8 py-4 border-t border-white/10 bg-[#05070A]/90 flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="font-mono text-[11px] tracking-widest text-white/55 hover:text-white transition"
          >
            ← RETURN TO CITY
          </button>
          <button
            onClick={() => onOpenContact(zone.titleKo)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold tracking-wide text-black transition hover:brightness-110"
            style={{ backgroundColor: zone.color }}
          >
            <span>프로젝트 문의</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </footer>
      </aside>
    </div>
  );
};
