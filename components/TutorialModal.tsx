'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, X } from 'lucide-react';
import type { Language } from '@/lib/game/types';
import { artUrl } from '@/lib/game/art';
import { TUTORIAL } from '@/lib/game/tutorial';
import { LOCALES } from '@/lib/game/i18n';
import './Tutorial.css';

interface TutorialModalProps {
  lang: Language;
  onClose: () => void;
  onStart: () => void;
}

export function TutorialModal({ lang, onClose, onStart }: TutorialModalProps) {
  const L = LOCALES[lang];
  const steps = TUTORIAL[lang];
  const [index, setIndex] = useState(0);
  const step = steps[index];
  const last = index === steps.length - 1;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setIndex((i) => Math.min(steps.length - 1, i + 1));
      if (event.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [steps.length]);

  return (
    <div className="tutorial-overlay" onClick={onClose}>
      <section
        className="cel-panel tutorial-modal animate-cel-pop"
        role="dialog"
        aria-modal="true"
        aria-label={L.tutorialTitle}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="tutorial-header">
          <span className="tutorial-book"><BookOpen size={23} /></span>
          <div>
            <div className="tutorial-kicker">{L.tutorial}</div>
            <h2 className="font-display">{L.tutorialTitle}</h2>
          </div>
          <button type="button" className="dismiss-button" onClick={onClose} aria-label={L.close}><X size={18} /></button>
        </header>

        <div className="tutorial-stage">
          <div className="tutorial-art" key={`${lang}-${index}`}>
            <div className="tutorial-art-frame">
              <Image
                src={artUrl(step.art)}
                alt=""
                fill
                sizes="(max-width: 560px) 320px, 180px"
                className="tutorial-illustration"
                referrerPolicy="no-referrer"
                draggable={false}
              />
            </div>
            <span className="tutorial-number">{String(index + 1).padStart(2, '0')}</span>
          </div>
          <article className="tutorial-copy" key={`copy-${lang}-${index}`}>
            <span className="tutorial-step-label">{index + 1} / {steps.length}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            <div className="tutorial-tip"><Check size={15} /><span>{step.tip}</span></div>
          </article>
        </div>

        <footer className="tutorial-footer">
          <div className="tutorial-dots" aria-hidden="true">
            {steps.map((_, i) => <i key={i} className={i === index ? 'active' : i < index ? 'done' : ''} />)}
          </div>
          <div className="tutorial-actions">
            {index > 0 ? (
              <button type="button" className="cel-btn tutorial-back" onClick={() => setIndex((i) => i - 1)}>
                <ArrowLeft size={16} /> {L.tutorialBack}
              </button>
            ) : <button type="button" className="cel-btn tutorial-back" onClick={onClose}>{L.cancel}</button>}
            {last ? (
              <button type="button" className="cel-btn cel-btn-gold tutorial-next" onClick={onStart}>
                <Check size={17} /> {L.tutorialStart}
              </button>
            ) : (
              <button type="button" className="cel-btn cel-btn-gold tutorial-next" onClick={() => setIndex((i) => i + 1)}>
                {L.tutorialNext} <ArrowRight size={17} />
              </button>
            )}
          </div>
        </footer>
      </section>
    </div>
  );
}
