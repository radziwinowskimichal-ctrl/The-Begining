import type { EraId, TribePresetId } from '../game/types';

const INK = '#2a1e17';

export function EraIcon({ era, className = 'w-5 h-5' }: { era: EraId; className?: string }) {
  if (era === 0) {
    // Paleolithic campfire flame
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none">
        <path
          d="M14 3.5C15.5 8 21.5 10.8 21.5 17C21.5 21.2 18.2 24.5 14 24.5C9.8 24.5 6.5 21.2 6.5 17C6.5 13.6 8.6 10.6 10.2 8.7C10.1 10.7 11.4 11.7 12.1 11.9C11.6 8.9 12.5 5.9 14 3.5Z"
          fill="#eb722c"
          stroke={INK}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M14 13.5C15.8 15.6 17.4 17.1 17.4 19.4C17.4 21.3 15.9 22.8 14 22.8C12.1 22.8 10.6 21.3 10.6 19.4C10.6 17.2 12.2 15.6 14 13.5Z"
          fill="#ffe066"
          stroke={INK}
          strokeWidth="1.4"
        />
      </svg>
    );
  }
  if (era === 1) {
    // Neolithic wheat sprout
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none">
        <path d="M14 24.5V6.5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M14 20C9 20 6 16.5 6 12C10.5 12 14 15 14 20Z" fill="#63be63" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M14 17C19 17 22 13.5 22 9C17.5 9 14 12 14 17Z" fill="#8ad86d" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <ellipse cx="14" cy="7" rx="3" ry="4.2" fill="#f7ca45" stroke={INK} strokeWidth="1.9" />
      </svg>
    );
  }
  if (era === 2) {
    // Bronze Age crested wheel/shield
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none">
        <circle cx="14" cy="14" r="10.2" fill="#e5a632" stroke={INK} strokeWidth="2.2" />
        <circle cx="14" cy="14" r="6" fill="#f8d477" stroke={INK} strokeWidth="1.8" />
        <circle cx="14" cy="14" r="2.5" fill="#9e5d10" stroke={INK} strokeWidth="1.5" />
        <path d="M14 3.8V8M14 20V24.2M3.8 14H8M20 14H24.2" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  // Classical Age marble column
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none">
      <rect x="6" y="4.5" width="16" height="4.2" rx="1.5" fill="#fffaf0" stroke={INK} strokeWidth="2" />
      <rect x="8.5" y="8.7" width="11" height="10.8" fill="#e8eef5" stroke={INK} strokeWidth="2" />
      <path d="M12 9V19.2M16 9V19.2" stroke="#5c7ea8" strokeWidth="1.7" />
      <rect x="5.5" y="19.5" width="17" height="4.2" rx="1.5" fill="#fffaf0" stroke={INK} strokeWidth="2" />
    </svg>
  );
}

export function TribeCrest({ tribeId, className = 'w-6 h-6' }: { tribeId: TribePresetId; className?: string }) {
  if (tribeId === 'solarii') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none">
        <circle cx="14" cy="14" r="11.5" fill="#d97a1e" stroke={INK} strokeWidth="2.2" />
        <path d="M14 5L16.2 10.2L21.8 10.5L17.6 14.3L18.9 19.8L14 16.9L9.1 19.8L10.4 14.3L6.2 10.5L11.8 10.2Z" fill="#ffe89c" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tribeId === 'sylvanii') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none">
        <circle cx="14" cy="14" r="11.5" fill="#348a54" stroke={INK} strokeWidth="2.2" />
        <path d="M14 6.5C18.8 9.2 20.5 14 18.2 18C16.8 20.2 14 21 14 21C14 21 11.2 20.2 9.8 18C7.5 14 9.2 9.2 14 6.5Z" fill="#c7f5a6" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M14 10V22" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none">
      <circle cx="14" cy="14" r="11.5" fill="#3967a6" stroke={INK} strokeWidth="2.2" />
      <path d="M6.8 19.5L12 10.2L15.2 15.2L17.7 11.8L21.5 19.5Z" fill="#dcecff" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function FoodIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path d="M10 17.5V5.5" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M10 14C6.5 14 4.2 11.5 4.2 8.2C7.4 8.2 10 10.5 10 14Z" fill="#5ec962" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M10 11.5C13.5 11.5 15.8 9 15.8 5.7C12.6 5.7 10 8 10 11.5Z" fill="#8ce874" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function ProdIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path d="M8.5 9L4 15.8" stroke="#6b4222" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M8.5 9L4 15.8" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
      <rect x="6.5" y="4" width="9.8" height="5.5" rx="1.6" transform="rotate(28 6.5 4)" fill="#e08d38" stroke={INK} strokeWidth="1.7" />
    </svg>
  );
}

export function LoreIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path
        d="M10 2.2L12.3 7.7L17.8 10L12.3 12.3L10 17.8L7.7 12.3L2.2 10L7.7 7.7Z"
        fill="#5fb8f5"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="10" r="2.1" fill="#e6f6ff" />
    </svg>
  );
}

export function GoldIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <circle cx="10" cy="10" r="7.4" fill="#f5bd38" stroke={INK} strokeWidth="1.8" />
      <circle cx="10" cy="10" r="4.3" fill="#ffe68a" stroke={INK} strokeWidth="1.2" />
    </svg>
  );
}

export function ScoreIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none">
      <path
        d="M10 2.3L12.4 7L17.6 7.8L13.8 11.5L14.7 16.7L10 14.2L5.3 16.7L6.2 11.5L2.4 7.8L7.6 7Z"
        fill="#ffd43b"
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

