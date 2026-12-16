'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import { artUrl } from '@/lib/game/art';
import {
  filterEncyclopediaItems,
  getEncyclopediaEntry,
  getEncyclopediaIndex,
  getRelatedIndexItems,
  type EncyclopediaCategory,
} from '@/lib/game/encyclopedia';
import { fmt, LOCALES } from '@/lib/game/i18n';
import type { GameState, Language, TribePresetId } from '@/lib/game/types';
import { TribeCrest } from './Icons';
import './EncyclopediaModal.css';

interface EncyclopediaModalProps {
  open: boolean;
  initialEntryId?: string | null;
  state?: GameState | null;
  lang: Language;
  onClose: () => void;
}

const CATEGORY_ORDER: EncyclopediaCategory[] = [
  'eras',
  'technologies',
  'units',
  'buildings',
  'world',
  'tribes',
];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function EncyclopediaModal({
  open,
  initialEntryId,
  state,
  lang,
  onClose,
}: EncyclopediaModalProps) {
  const L = LOCALES[lang];
  const indexItems = useMemo(() => getEncyclopediaIndex(lang), [lang]);

  const [category, setCategory] = useState<EncyclopediaCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialEntryId || 'era:0');
  const [history, setHistory] = useState<string[]>([]);
  const [mobileView, setMobileView] = useState<'index' | 'article'>(initialEntryId ? 'article' : 'index');
  const articleScrollRef = useRef<HTMLDivElement>(null);

  const filteredItems = useMemo(
    () => filterEncyclopediaItems(indexItems, category, query),
    [indexItems, category, query]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<EncyclopediaCategory | 'all', number> = {
      all: indexItems.length,
      eras: 0,
      technologies: 0,
      units: 0,
      buildings: 0,
      world: 0,
      tribes: 0,
    };
    for (const item of indexItems) {
      counts[item.category]++;
    }
    return counts;
  }, [indexItems]);

  const activeEntryId = useMemo(() => {
    if (getEncyclopediaEntry(selectedId, { lang, state })) return selectedId;
    return filteredItems[0]?.entryId ?? 'era:0';
  }, [selectedId, filteredItems, lang, state]);

  const entry = useMemo(
    () => getEncyclopediaEntry(activeEntryId, { state, lang }),
    [activeEntryId, state, lang]
  );

  const relatedItems = useMemo(
    () => (entry ? getRelatedIndexItems(entry.relatedIds, lang) : []),
    [entry, lang]
  );

  useEffect(() => {
    if (articleScrollRef.current) {
      articleScrollRef.current.scrollTop = 0;
    }
  }, [activeEntryId]);

  if (!open) return null;

  const selectEntry = (nextId: string, pushHistory = false) => {
    if (nextId === activeEntryId) {
      setMobileView('article');
      return;
    }
    if (pushHistory && activeEntryId) {
      setHistory((prev) => [...prev.slice(-11), activeEntryId]);
    }
    setSelectedId(nextId);
    setMobileView('article');
  };

  const navigateBackHistory = () => {
    if (history.length === 0) return;
    const prevId = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setSelectedId(prevId);
    setMobileView('article');
  };

  const resetFilters = () => {
    setCategory('all');
    setQuery('');
  };

  const tribeId = entry?.entryId.startsWith('tribe:')
    ? (entry.entryId.split(':')[1] as TribePresetId)
    : null;

  return (
    <div
      className="encyclopedia-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="encyclopedia-modal-title"
      onClick={onClose}
    >
      <div
        className="encyclopedia-shell cel-panel animate-cel-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="encyclopedia-topbar">
          <div className="encyclopedia-brand">
            <span className="encyclopedia-brand-icon" aria-hidden="true">
              <BookOpen className="w-5 h-5" />
            </span>
            <div className="encyclopedia-brand-text">
              <div className="encyclopedia-title-row">
                <h2 id="encyclopedia-modal-title">{L.encyclopediaTitle}</h2>
                <span className="encyclopedia-count-text">
                  {fmt(L.encyclopediaEntriesCount, indexItems.length)}
                </span>
              </div>
              <p className="encyclopedia-subtitle">{L.encyclopediaSubtitle}</p>
            </div>
          </div>

          <div className="encyclopedia-controls">
            <label className="encyclopedia-search-box">
              <Search className="w-4 h-4 encyclopedia-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={L.encyclopediaSearchPlaceholder}
                aria-label={L.encyclopediaSearchPlaceholder}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  className="encyclopedia-search-clear"
                  onClick={() => setQuery('')}
                  aria-label={L.encyclopediaClearFilter}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </label>

            <button
              type="button"
              className="dismiss-button encyclopedia-close-btn"
              onClick={onClose}
              aria-label={L.close}
              title={L.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <nav className="encyclopedia-tabs" aria-label={L.encyclopedia}>
          <button
            type="button"
            className="encyclopedia-tab"
            aria-pressed={category === 'all'}
            onClick={() => {
              setCategory('all');
              setMobileView('index');
            }}
          >
            <span>{L.encyclopediaAllCategory}</span>
            <span className="encyclopedia-tab-num">{categoryCounts.all}</span>
          </button>

          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              type="button"
              className="encyclopedia-tab"
              aria-pressed={category === cat}
              onClick={() => {
                setCategory(cat);
                setMobileView('index');
              }}
            >
              <span>{L.encyclopediaCategories[cat]}</span>
              <span className="encyclopedia-tab-num">{categoryCounts[cat]}</span>
            </button>
          ))}
        </nav>

        <div className="encyclopedia-workspace" data-mobile-view={mobileView}>
          <aside className="encyclopedia-index cel-scroll" aria-label={L.encyclopediaBackToIndex}>
            {filteredItems.length === 0 ? (
              <div className="encyclopedia-empty">
                <p>{L.encyclopediaNoResults}</p>
                <button type="button" className="cel-btn encyclopedia-reset-btn" onClick={resetFilters}>
                  {L.encyclopediaClearFilter}
                </button>
              </div>
            ) : (
              <ul className="encyclopedia-index-list">
                {filteredItems.map((item) => {
                  const active = item.entryId === activeEntryId;
                  return (
                    <li key={item.entryId}>
                      <button
                        type="button"
                        className="encyclopedia-index-btn"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => selectEntry(item.entryId, false)}
                      >
                        <img
                          src={artUrl(item.art)}
                          alt=""
                          width={38}
                          height={38}
                          className="encyclopedia-index-thumb"
                        />
                        <span className="encyclopedia-index-copy">
                          <span className="encyclopedia-index-title">{item.title}</span>
                          <span className="encyclopedia-index-kicker">{item.kicker}</span>
                        </span>
                        <ChevronRight className="w-4 h-4 encyclopedia-index-arrow" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          <main
            ref={articleScrollRef}
            className="encyclopedia-article cel-scroll"
            tabIndex={0}
          >
            {entry && (
              <article className="encyclopedia-monograph">
                <div className="encyclopedia-article-nav">
                  <button
                    type="button"
                    className="cel-btn encyclopedia-mobile-index-btn"
                    onClick={() => setMobileView('index')}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{L.encyclopediaBackToIndex}</span>
                  </button>

                  {history.length > 0 && (
                    <button
                      type="button"
                      className="cel-btn encyclopedia-history-btn"
                      onClick={navigateBackHistory}
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>{L.encyclopediaBackHistory}</span>
                    </button>
                  )}
                </div>

                <header className="encyclopedia-article-header">
                  <p className="encyclopedia-meta-line">
                    <span>{entry.categoryLabel}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{entry.dating}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{entry.discipline}</span>
                  </p>
                  <h1 className="encyclopedia-article-title">{entry.title}</h1>
                  <p className="encyclopedia-article-subtitle">{entry.subtitle}</p>
                  {entry.gameStatus && (
                    <p className="encyclopedia-status-line">
                      <strong>{L.encyclopediaInGameStatus}:</strong> {entry.gameStatus}
                    </p>
                  )}
                </header>

                <section className="encyclopedia-exhibit">
                  <figure className="encyclopedia-plate">
                    <div className="encyclopedia-plate-stage">
                      <img
                        src={artUrl(entry.art)}
                        alt={entry.title}
                        className="encyclopedia-plate-img"
                      />
                      {tribeId && (
                        <div className="encyclopedia-plate-crest">
                          <TribeCrest tribeId={tribeId} className="w-16 h-16" />
                        </div>
                      )}
                      {entry.secondaryArt && (
                        <img
                          src={artUrl(entry.secondaryArt)}
                          alt=""
                          className="encyclopedia-plate-secondary"
                        />
                      )}
                    </div>
                    <figcaption>{entry.figureCaption}</figcaption>
                  </figure>

                  <aside className="encyclopedia-ledger">
                    {entry.mechanics.length > 0 && (
                      <div className="encyclopedia-ledger-block">
                        <h3>{L.encyclopediaStatsLabel}</h3>
                        <dl className="encyclopedia-stats-dl">
                          {entry.mechanics.map((row) => (
                            <div key={`${row.label}-${row.value}`} className="encyclopedia-stat-row">
                              <dt>{row.label}</dt>
                              <dd>{row.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    {entry.synergies.length > 0 && (
                      <div className="encyclopedia-ledger-block">
                        <h3>{L.encyclopediaSynergyLabel}</h3>
                        <ul className="encyclopedia-synergy-list">
                          {entry.synergies.map((syn, idx) => (
                            <li key={idx}>{syn}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </aside>
                </section>

                <section className="encyclopedia-essay">
                  <h2 className="encyclopedia-section-heading">
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>{L.encyclopediaEssayLabel}</span>
                  </h2>
                  <p className="encyclopedia-lead">{entry.lead}</p>
                  {entry.paragraphs.map((para, idx) => (
                    <p
                      key={idx}
                      className={idx === 0 ? 'encyclopedia-body-para encyclopedia-dropcap' : 'encyclopedia-body-para'}
                    >
                      {para}
                    </p>
                  ))}
                </section>

                <section className="encyclopedia-facts">
                  <h2 className="encyclopedia-section-heading">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>{L.encyclopediaFactsLabel}</span>
                  </h2>
                  <ol className="encyclopedia-facts-list">
                    {entry.scientificFacts.map((fact, idx) => (
                      <li key={idx} className="encyclopedia-fact-item">
                        <span className="encyclopedia-fact-num" aria-hidden="true">
                          {ROMAN_NUMERALS[idx] ?? `${idx + 1}`}.
                        </span>
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                {relatedItems.length > 0 && (
                  <section className="encyclopedia-related">
                    <h2 className="encyclopedia-section-heading">{L.encyclopediaRelatedLabel}</h2>
                    <div className="encyclopedia-related-grid">
                      {relatedItems.map((rel) => (
                        <button
                          key={rel.entryId}
                          type="button"
                          className="encyclopedia-related-card"
                          onClick={() => selectEntry(rel.entryId, true)}
                        >
                          <img
                            src={artUrl(rel.art)}
                            alt=""
                            width={36}
                            height={36}
                            className="encyclopedia-related-thumb"
                          />
                          <span className="encyclopedia-related-copy">
                            <span className="encyclopedia-related-title">{rel.title}</span>
                            <span className="encyclopedia-related-kicker">{rel.kicker}</span>
                          </span>
                          <ChevronRight className="w-4 h-4 encyclopedia-index-arrow" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </article>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
