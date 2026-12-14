import React, { useState } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { ARGOS_BRAND, ZONES } from '../data/argosData';

interface ContactModalProps {
  presetTopic?: string;
  onClose: () => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({ presetTopic, onClose }) => {
  const [category, setCategory] = useState(presetTopic || '박람회 · 전시 공간');
  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [schedule, setSchedule] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-reveal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#080A0F] border border-white/15 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-[2px] bg-gradient-to-r from-[#B8FF1A] to-transparent" />
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div>
            <div className="font-mono text-[10px] tracking-[0.22em] text-[#B8FF1A]">
              START A PROJECT
            </div>
            <h2 className="text-lg font-semibold text-white mt-0.5">프로젝트 기획 · 견적 문의</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/50 hover:text-white transition"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-[#B8FF1A]">
              <Check className="w-4 h-4" />
              <span>INQUIRY READY</span>
            </div>
            <p className="text-sm text-white/75 leading-relaxed">
              입력하신 내용이 정리되었습니다. 아래 버튼으로 공식 메일(
              <span className="text-white">{ARGOS_BRAND.contact.email}</span>)로 바로 발송하거나,
              운영 배포 시 백엔드 API와 연동해 자동 접수할 수 있습니다.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={`mailto:${ARGOS_BRAND.contact.email}?subject=${encodeURIComponent(
                  `[ARGOS 문의] ${category} - ${company}`
                )}&body=${encodeURIComponent(
                  `회사/기관: ${company}\n담당자: ${contactName}\n연락처/이메일: ${email}\n예상 일정: ${schedule}\n\n내용:\n${message}`
                )}`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#B8FF1A] text-black font-bold text-xs tracking-wider"
              >
                <span>메일 앱으로 전송</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={onClose}
                className="px-4 py-2.5 border border-white/15 text-xs font-mono text-white/70 hover:text-white"
              >
                CLOSE
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                PROJECT CATEGORY
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF1A]"
              >
                {presetTopic && <option value={presetTopic}>{presetTopic}</option>}
                {ZONES.filter((z) => z.id !== 'hub').map((z) => (
                  <option key={z.id} value={z.titleKo}>
                    {z.titleKo}
                  </option>
                ))}
                <option value="올인원 통합 프로젝트">올인원 통합 프로젝트</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                  COMPANY / ORG *
                </label>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="한화오션 / 선그로우"
                  className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#B8FF1A]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                  CONTACT NAME *
                </label>
                <input
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="담당자 성함"
                  className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#B8FF1A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                  EMAIL / PHONE *
                </label>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#B8FF1A]"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                  TIMELINE / SCALE
                </label>
                <input
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                  placeholder="2027.03 / 300명"
                  className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#B8FF1A]"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] tracking-[0.18em] text-white/45 mb-1.5">
                PROJECT BRIEF
              </label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="행사 목적, 필요 범위(기획·3D·영상·현장운영)를 간단히 남겨주세요."
                className="w-full px-3.5 py-2.5 bg-[#050608] border border-white/15 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-[#B8FF1A] resize-none"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <span className="font-mono text-[11px] text-white/45">
                {ARGOS_BRAND.contact.email}
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#B8FF1A] text-black font-bold text-xs tracking-wider hover:brightness-110 transition"
              >
                <span>SUBMIT BRIEF</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
