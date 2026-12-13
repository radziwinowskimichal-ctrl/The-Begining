'use client';

import type { Language } from '@/lib/game/types';

const LANGS: { code: Language; label: string }[] = [
  { code: 'pl', label: 'PL' },
  { code: 'de', label: 'DE' },
  { code: 'en', label: 'EN' },
];

export function LanguageSwitch({
  lang,
  onChange,
}: {
  lang: Language;
  onChange: (l: Language) => void;
}) {
  return (
    <div className="cel-panel-sm inline-flex items-center rounded-full p-1 gap-0.5">
      {LANGS.map((item) => {
        const active = lang === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => onChange(item.code)}
            className={`px-2.5 py-1 text-xs font-black tracking-wide rounded-full transition-all cursor-pointer ${
              active
                ? 'bg-[#e69d2c] text-[#24160b] border-2 border-[#2a1e17] shadow-[0_1.5px_0_#2a1e17]'
                : 'text-[#544032] hover:bg-[#ead7b3]/70 border-2 border-transparent'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
