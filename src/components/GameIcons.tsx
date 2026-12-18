import { useI18n } from '../i18n';
import type { HerbId } from '../game/types';

export function TitleLockup() {
  const { t } = useI18n();
  return (
    <svg
      viewBox="0 0 380 120"
      className="h-auto w-[min(360px,82vw)] drop-shadow-[0_4px_16px_rgba(20,12,8,0.55)]"
      role="img"
      aria-label="KattleHollow"
    >
      {/* Kettle silhouette emblem */}
      <g transform="translate(8, 18)">
        <path
          d="M16 32 C16 20, 44 20, 44 32 L47 48 C47 56, 13 56, 13 48 Z"
          fill="#d9824c"
          stroke="#2b1b12"
          strokeWidth="2.5"
        />
        <path
          d="M21 23 C21 12, 39 12, 39 23"
          fill="none"
          stroke="#f5dec0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M45 36 C53 33, 55 25, 57 22"
          fill="none"
          stroke="#d9824c"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <ellipse cx="30" cy="24" rx="10" ry="3" fill="#f0b67f" stroke="#2b1b12" strokeWidth="1.8" />
        {/* Warm steam curls */}
        <path
          d="M27 10 C25 5, 31 3, 29 -2 M35 12 C33 7, 39 5, 37 0"
          fill="none"
          stroke="#fde8c8"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>

      {/* Storybook display wordmark */}
      <text
        x="76"
        y="62"
        fill="#fff5e6"
        stroke="#271911"
        strokeWidth="5"
        paintOrder="stroke fill"
        style={{
          fontFamily: '"Fraunces", Georgia, serif',
          fontSize: '42px',
          fontWeight: 700,
          letterSpacing: '-0.02em',
        }}
      >
        KattleHollow
      </text>
      <text
        x="78"
        y="88"
        fill="#f3dcc0"
        stroke="#271911"
        strokeWidth="3"
        paintOrder="stroke fill"
        style={{
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '14px',
          fontWeight: 500,
          letterSpacing: '0.06em',
        }}
      >
        {t.title.subtitle}
      </text>
    </svg>
  );
}

export function HerbIcon({ herbId, className = 'w-5 h-5' }: { herbId: HerbId; className?: string }) {
  if (herbId === 'chamomile') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 20V11" stroke="#3c5e36" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="12" cy="8" r="5" fill="#f7cf60" stroke="#2d1f14" strokeWidth="1.5" />
        <circle cx="12" cy="8" r="2.1" fill="#d97b29" />
      </svg>
    );
  }
  if (herbId === 'mint') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 20V7" stroke="#2d4c32" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M12 13 C6 13, 5 7, 11 6 C12 9, 12 11, 12 13 Z"
          fill="#7fc991"
          stroke="#213825"
          strokeWidth="1.4"
        />
        <path
          d="M12 11 C18 11, 19 5, 13 4 C12 7, 12 9, 12 11 Z"
          fill="#98dfa8"
          stroke="#213825"
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  if (herbId === 'lavender') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 21V9" stroke="#3f5d39" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="12" cy="7.5" rx="3.2" ry="4.8" fill="#a88cd9" stroke="#2b1e3d" strokeWidth="1.5" />
        <circle cx="12" cy="5.5" r="1.4" fill="#d2c0f2" />
      </svg>
    );
  }
  if (herbId === 'hibiscus') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 21V13" stroke="#3f5d39" strokeWidth="2" strokeLinecap="round" />
        <g stroke="#3a0f18" strokeWidth="1.3">
          <ellipse cx="12" cy="6" rx="3" ry="3.6" fill="#d0465f" />
          <ellipse cx="7.2" cy="9.6" rx="3.4" ry="3" fill="#c23d55" />
          <ellipse cx="16.8" cy="9.6" rx="3.4" ry="3" fill="#c23d55" />
          <ellipse cx="9.4" cy="13.2" rx="3" ry="2.6" fill="#b5344c" />
          <ellipse cx="14.6" cy="13.2" rx="3" ry="2.6" fill="#b5344c" />
        </g>
        <circle cx="12" cy="10" r="1.6" fill="#f6d26b" />
      </svg>
    );
  }
  if (herbId === 'lemongrass') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <g fill="none" strokeLinecap="round">
          <path d="M12 21 C11 14, 9 9, 6 3" stroke="#7d8d33" strokeWidth="2.4" />
          <path d="M12 21 C12 13, 13 8, 13 2" stroke="#b8c45a" strokeWidth="2.4" />
          <path d="M12 21 C13 15, 16 10, 19 5" stroke="#9aab45" strokeWidth="2.4" />
        </g>
      </svg>
    );
  }
  if (herbId === 'jasmine') {
    // Five pointed white petals around a pale gold eye
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 21V14" stroke="#3f5d39" strokeWidth="2" strokeLinecap="round" />
        <g fill="#f6f2e2" stroke="#3b3a4a" strokeWidth="1.3" strokeLinejoin="round">
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} d="M12 9 C10.6 6.6 11 4 12 2.6 C13 4 13.4 6.6 12 9 Z" transform={`rotate(${a} 12 9)`} />
          ))}
        </g>
        <circle cx="12" cy="9" r="1.5" fill="#f2d27a" />
      </svg>
    );
  }
  if (herbId === 'calendula') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 21V12" stroke="#3c5e36" strokeWidth="2.2" strokeLinecap="round" />
        {[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => (
          <ellipse key={a} cx="12" cy="4.2" rx="1.7" ry="3.2" fill="#f29a2e" stroke="#2d1f14" strokeWidth="0.9" transform={`rotate(${a} 12 8.5)`} />
        ))}
        <circle cx="12" cy="8.5" r="2.4" fill="#9a4a1c" stroke="#2d1f14" strokeWidth="1" />
      </svg>
    );
  }
  if (herbId === 'lotus') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <ellipse cx="12" cy="18.5" rx="9" ry="3" fill="#4f8a4a" stroke="#213825" strokeWidth="1.3" />
        <path d="M12 16 C7 15, 5 11, 6 8 C9 9, 11 12, 12 16 Z" fill="#f3a6c4" stroke="#2d1f14" strokeWidth="1.2" />
        <path d="M12 16 C17 15, 19 11, 18 8 C15 9, 13 12, 12 16 Z" fill="#f3a6c4" stroke="#2d1f14" strokeWidth="1.2" />
        <path d="M12 16 C9.5 12, 10 7, 12 4.5 C14 7, 14.5 12, 12 16 Z" fill="#f8c3d8" stroke="#2d1f14" strokeWidth="1.2" />
      </svg>
    );
  }
  if (herbId === 'ginger') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path d="M12 12 C10 7, 8 5, 6 3 M12 12 C13 7, 15 5, 18 3" stroke="#4f7a3c" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path
          d="M4 16 C4 13, 8 12, 10 14 C11 12, 15 12, 15 14 C17 13, 21 14, 20 17 C19 20, 6 21, 4 16 Z"
          fill="#d9a35b"
          stroke="#4a2f15"
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 20V11" stroke="#475c35" strokeWidth="2" strokeLinecap="round" />
      <circle cx="9.5" cy="9.5" r="3.4" fill="#dc6a50" stroke="#2f1712" strokeWidth="1.4" />
      <circle cx="14.5" cy="8" r="3.2" fill="#e57f65" stroke="#2f1712" strokeWidth="1.4" />
    </svg>
  );
}
