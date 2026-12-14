import React from 'react';
import { ZONES, ZoneId } from '../data/argosData';
import { DroneTelemetry } from './ArgosWorld3D';

interface MinimapProps {
  telemetry: DroneTelemetry;
  nearbyZone: ZoneId | null;
  onSelectZone: (zoneId: ZoneId) => void;
}

export const Minimap: React.FC<MinimapProps> = ({ telemetry, nearbyZone, onSelectZone }) => {
  const toMap = (val: number) => ((val + 44) / 88) * 120;
  const dx = Math.max(8, Math.min(112, toMap(telemetry.x)));
  const dy = Math.max(8, Math.min(112, toMap(telemetry.z)));

  return (
    <div className="hidden md:flex flex-col items-end gap-1.5 select-none">
      <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.18em] text-white/45">
        <span className={telemetry.boosting ? 'text-[#B8FF1A]' : ''}>
          {telemetry.boosting ? 'BOOST' : 'CRUISE'} {Math.round(telemetry.speed * 3.2)} KM/H
        </span>
        <span>
          {telemetry.x.toFixed(0)}/{telemetry.z.toFixed(0)}
        </span>
      </div>
      <svg
        viewBox="0 0 120 120"
        className="w-28 h-28 bg-[#050608]/55 backdrop-blur-sm border border-white/15"
      >
        <circle cx="60" cy="60" r="16" stroke="rgba(255,255,255,0.08)" fill="none" />
        <circle cx="60" cy="60" r="44" stroke="rgba(255,255,255,0.1)" fill="none" />
        <line x1="60" y1="0" x2="60" y2="120" stroke="rgba(255,255,255,0.05)" />
        <line x1="0" y1="60" x2="120" y2="60" stroke="rgba(255,255,255,0.05)" />

        {ZONES.filter((z) => z.id !== 'hub').map((z) => (
          <line
            key={`l-${z.id}`}
            x1="60"
            y1="60"
            x2={toMap(z.position[0])}
            y2={toMap(z.position[1])}
            stroke={z.color}
            strokeOpacity="0.24"
            strokeWidth="0.9"
          />
        ))}

        {ZONES.map((z) => {
          const cx = toMap(z.position[0]);
          const cy = toMap(z.position[1]);
          const hot = nearbyZone === z.id;
          return (
            <g key={z.id} onClick={() => onSelectZone(z.id)} className="cursor-pointer">
              {hot && (
                <circle
                  cx={cx}
                  cy={cy}
                  r="7"
                  fill="none"
                  stroke={z.color}
                  strokeWidth="1"
                  strokeOpacity="0.85"
                />
              )}
              <rect
                x={cx - 2.5}
                y={cy - 2.5}
                width="5"
                height="5"
                fill={z.color}
                opacity={hot ? 1 : 0.78}
              />
              <title>{z.titleKo}</title>
            </g>
          );
        })}

        <g transform={`translate(${dx}, ${dy}) rotate(${(-telemetry.heading * 180) / Math.PI})`}>
          <polygon points="0,-5 3.5,3.5 0,1.5 -3.5,3.5" fill="#B8FF1A" />
        </g>
      </svg>
    </div>
  );
};
