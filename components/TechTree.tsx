'use client';

import { useMemo } from 'react';
import { Check, FlaskConical, Lock, Sparkles } from 'lucide-react';
import type { Faction, Language, SparkId, TechBranchId } from '@/lib/game/types';
import { SPARKS, TECH_BRANCHES, type SparkDef } from '@/lib/game/data';
import {
  canQueueResearch,
  formatTechTurns,
  getMissingTechPrerequisites,
  getSparkCost,
  getTechProgress,
  getTechTurnsEstimate,
} from '@/lib/game/engine';
import { fmt, LOCALES } from '@/lib/game/i18n';
import { LoreIcon } from './Icons';
import { Miniature } from './Miniature';

const NODE_W = 148;
const NODE_H = 74;
const COL_GAP = 15;
const ROW_GAP = 10;
const HEADER_H = 44;
const PAD = 10;

const colX = (col: number) => PAD + col * (NODE_W + COL_GAP);
const laneY = (lane: number) => PAD + HEADER_H + lane * (NODE_H + ROW_GAP);

interface TechTreeProps {
  faction?: Faction;
  loreIncome?: number;
  lang: Language;
  selectedId: SparkId | null;
  branchFilter?: TechBranchId | 'all';
  onSelect: (id: SparkId) => void;
}

interface BranchCanvasProps {
  branchId: TechBranchId;
  accent: string;
  tint: string;
  techs: SparkDef[];
  faction?: Faction;
  loreIncome: number;
  lang: Language;
  selectedId: SparkId | null;
  onSelect: (id: SparkId) => void;
}

function BranchTreeCanvas({
  branchId,
  accent,
  tint,
  techs,
  faction,
  loreIncome,
  lang,
  selectedId,
  onSelect,
}: BranchCanvasProps) {
  const L = LOCALES[lang];
  const branchText = L.techBranches[branchId];
  const techMap = useMemo(() => new Map(techs.map((t) => [t.id, t])), [techs]);
  const maxCol = useMemo(() => Math.max(...techs.map((t) => t.col)), [techs]);
  const canvasW = PAD * 2 + (maxCol + 1) * NODE_W + maxCol * COL_GAP;
  const canvasH = PAD * 2 + HEADER_H + 3 * NODE_H + 2 * ROW_GAP;
  const knownCount = faction ? techs.filter((t) => faction.sparks.includes(t.id)).length : 0;

  const edges = techs.flatMap((target) =>
    (target.requires ?? [])
      .filter((source) => techMap.has(source))
      .map((source) => {
        const a = techMap.get(source)!;
        const startX = colX(a.col) + NODE_W;
        const startY = laneY(a.lane) + NODE_H / 2;
        const endX = colX(target.col);
        const endY = laneY(target.lane) + NODE_H / 2;
        const curve = Math.max(20, (endX - startX) * 0.48);

        const sourceOwned = !!faction?.sparks.includes(source);
        const targetOwned = !!faction?.sparks.includes(target.id);
        const isActiveTarget = faction?.activeResearch === target.id;
        const isQueuedTarget = !!faction?.researchQueue?.includes(target.id);
        const selected = selectedId === source || selectedId === target.id;

        const edgeClass =
          targetOwned && sourceOwned
            ? 'is-owned'
            : isActiveTarget || isQueuedTarget || (sourceOwned && canQueueResearch(faction!, target.id))
            ? 'is-ready'
            : !faction
            ? 'is-preview'
            : 'is-locked';

        return {
          key: `${source}-${target.id}`,
          d: `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`,
          endX,
          endY,
          edgeClass,
          selected,
        };
      })
  );

  return (
    <section
      className="tech-branch-card"
      data-branch={branchId}
      aria-label={branchText.name}
    >
      <div className="tech-branch-banner" style={{ borderLeftColor: accent, background: tint }}>
        <div className="tech-branch-title">
          <strong style={{ color: accent }}>{branchText.name}</strong>
          <span>{branchText.desc}</span>
        </div>
        <span className="tech-branch-count tabular-nums">
          {faction ? `${knownCount}/${techs.length}` : `${techs.length}`}
        </span>
      </div>

      <div className="tech-branch-scroll">
        <div className="tech-tree-canvas" style={{ width: canvasW, height: canvasH }}>
          <div className="tech-era-row-guides" style={{ top: 8, height: 26 }}>
            {Array.from({ length: maxCol + 1 }, (_, c) => {
              const colTechs = techs.filter((t) => t.col === c);
              const eras = [...new Set(colTechs.map((t) => t.era))].sort((a, b) => a - b);
              const minEra = eras[0] ?? 0;
              const eraLabel =
                eras.length <= 1
                  ? L.eras[minEra].name
                  : `${L.eras[minEra].name} / ${L.eras[eras[eras.length - 1]].name}`;
              return (
                <span
                  key={c}
                  className="tech-col-era-pill"
                  data-era={eras.length <= 1 ? minEra : 'mixed'}
                  style={{ left: colX(c), width: NODE_W }}
                >
                  {eraLabel}
                </span>
              );
            })}
          </div>

          <svg
            className="tech-edges"
            width={canvasW}
            height={canvasH}
            viewBox={`0 0 ${canvasW} ${canvasH}`}
            aria-hidden="true"
          >
            {edges.map((edge) => (
              <g key={edge.key}>
                <path
                  className={`tech-edge ${edge.edgeClass} ${edge.selected ? 'is-highlighted' : ''}`}
                  d={edge.d}
                />
                <circle
                  cx={edge.endX - 1}
                  cy={edge.endY}
                  r={edge.selected ? 3.8 : 2.9}
                  className={`tech-edge-dot ${edge.edgeClass}`}
                />
              </g>
            ))}
          </svg>

          {techs.map((tech) => {
            const x = colX(tech.col);
            const y = laneY(tech.lane);
            const owned = !!faction?.sparks.includes(tech.id);
            const isActive = faction?.activeResearch === tech.id;
            const queueIdx = faction?.researchQueue?.indexOf(tech.id) ?? -1;
            const isQueued = queueIdx >= 0;
            const missing = faction ? getMissingTechPrerequisites(faction, tech.id) : (tech.requires ?? []);
            const eraOk = !faction || tech.era <= faction.era;
            const readyNow = !!faction && !owned && eraOk && missing.length === 0;
            const status = owned
              ? 'owned'
              : isActive
              ? 'available'
              : readyNow || isQueued
              ? 'reachable'
              : eraOk
              ? 'reachable'
              : 'locked';
            const name = L.sparks[tech.id].name;
            const cost = faction ? getSparkCost(faction, tech.id) : tech.cost;
            const progress = faction ? getTechProgress(faction, tech.id) : 0;
            const pct = owned ? 100 : Math.min(100, (100 * progress) / Math.max(1, cost));
            const est = faction && !owned ? getTechTurnsEstimate(faction, tech.id, loreIncome) : null;
            const turnsLabel = est ? fmt(L.turnsProgressFmt, formatTechTurns(est.exact, lang)) : null;

            return (
              <button
                key={tech.id}
                type="button"
                data-testid={`tech-node-${tech.id}`}
                data-node-era={tech.era}
                data-active={isActive ? 'true' : 'false'}
                data-queued={isQueued ? String(queueIdx + 1) : 'false'}
                className={`tech-node ${status} ${isActive ? 'is-active-research' : ''} ${
                  isQueued ? 'is-queued-research' : ''
                } ${selectedId === tech.id ? 'is-selected' : ''}`}
                style={{ left: x, top: y, width: NODE_W, height: NODE_H }}
                onClick={() => onSelect(tech.id)}
                aria-pressed={selectedId === tech.id}
                aria-label={`${name} • ${L.eras[tech.era].name}${
                  owned ? ` • ${L.unlocked}` : ` • ${Math.floor(progress)}/${cost} ${L.lore}`
                }${turnsLabel ? ` (${turnsLabel})` : ''}`}
                data-tip-title={name}
                data-tip-body={L.sparks[tech.id].effect}
                data-tip-flavor={L.sparks[tech.id].eureka}
              >
                <span className="tech-node-icon">
                  <Miniature art={`tech-${tech.id}`} className="size-full" />
                  {tech.isCatalyst && <Sparkles className="tech-node-catalyst" size={11} />}
                </span>
                <span className="tech-node-text">
                  <strong>{name}</strong>
                  <small className="tabular-nums">
                    {owned ? (
                      <>
                        <Check size={11} />
                        {L.unlocked}
                      </>
                    ) : (
                      <>
                        <LoreIcon className="size-3" />
                        <span>
                          {progress > 0 ? `${Math.floor(progress)}/${cost}` : cost}
                        </span>
                        {turnsLabel && <em className="tech-node-turns">{turnsLabel}</em>}
                      </>
                    )}
                  </small>
                </span>
                <span className="tech-node-state" aria-hidden="true">
                  {owned ? (
                    <Check size={10} strokeWidth={4} />
                  ) : isActive ? (
                    <FlaskConical size={9} />
                  ) : isQueued ? (
                    <span className="tech-node-qnum">{queueIdx + 1}</span>
                  ) : !eraOk || missing.length > 0 ? (
                    <Lock size={9} />
                  ) : null}
                </span>
                {!owned && progress > 0 && (
                  <span className="tech-node-progress" aria-hidden="true">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function TechTree({
  faction,
  loreIncome = 0,
  lang,
  selectedId,
  branchFilter = 'all',
  onSelect,
}: TechTreeProps) {
  const L = LOCALES[lang];
  const branches = useMemo(
    () =>
      branchFilter === 'all'
        ? TECH_BRANCHES
        : TECH_BRANCHES.filter((b) => b.id === branchFilter),
    [branchFilter]
  );

  return (
    <div className="tech-branches-stack" aria-label={L.techTree}>
      {branches.map((branch) => {
        const techs = SPARKS.filter((s) => s.branch === branch.id);
        return (
          <BranchTreeCanvas
            key={branch.id}
            branchId={branch.id}
            accent={branch.accent}
            tint={branch.tint}
            techs={techs}
            faction={faction}
            loreIncome={loreIncome}
            lang={lang}
            selectedId={selectedId}
            onSelect={onSelect}
          />
        );
      })}
    </div>
  );
}
