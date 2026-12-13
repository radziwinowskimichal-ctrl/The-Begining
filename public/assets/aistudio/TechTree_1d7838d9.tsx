import { useLayoutEffect, useRef } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import type { EraId, Faction, Language, SparkId } from '../game/types';
import { ERAS, SPARK_MAP, SPARKS } from '../game/data';
import { canUnlockSpark, getMissingTechPrerequisites, getSparkCost } from '../game/engine';
import { LOCALES } from '../game/i18n';
import { settlementArt } from '../game/art';
import { LoreIcon } from './Icons';
import { Miniature } from './Miniature';

/*
 * Eight stages, two per era. Every edge points to the right, so the tree is
 * read left-to-right. The stage split also makes same-era prerequisites clear
 * (for example pottery -> bronze working).
 */
export const TECH_STAGES: SparkId[][] = [
  ['fire', 'tracking', 'basketry'],
  ['flint', 'hideworking', 'grain'],
  ['pottery', 'megaliths', 'husbandry'],
  ['irrigation', 'carpentry', 'bronze_work'],
  ['wheel', 'writing', 'calendar'],
  ['sailing', 'weights', 'masonry'],
  ['iron_craft', 'coinage', 'theatre'],
  ['watermill', 'architecture', 'philosophy'],
];

const NODE_W = 118;
const NODE_H = 76;
const COL_GAP = 18;
const ERA_GAP = 14;
const ROW_GAP = 10;
const HEADER_H = 56;
const PAD = 14;

const stageX = (stage: number) => PAD + stage * (NODE_W + COL_GAP) + Math.floor(stage / 2) * ERA_GAP;
const nodeY = (row: number) => PAD + HEADER_H + row * (NODE_H + ROW_GAP);
export const TREE_WIDTH = PAD * 2 + TECH_STAGES.length * NODE_W + (TECH_STAGES.length - 1) * COL_GAP + 3 * ERA_GAP;
export const TREE_HEIGHT = PAD * 2 + HEADER_H + 3 * NODE_H + 2 * ROW_GAP;

const positions = new Map<SparkId, { x: number; y: number; stage: number; row: number }>();
TECH_STAGES.forEach((stage, stageIndex) => {
  stage.forEach((id, row) => {
    positions.set(id, { x: stageX(stageIndex), y: nodeY(row), stage: stageIndex, row });
  });
});

interface TechTreeProps {
  faction?: Faction;
  lang: Language;
  selectedId: SparkId | null;
  initialEra?: EraId;
  onSelect: (id: SparkId) => void;
}

export function TechTree({ faction, lang, selectedId, initialEra, onSelect }: TechTreeProps) {
  const L = LOCALES[lang];
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const from = (id: SparkId) => positions.get(id)!;

  useLayoutEffect(() => {
    const viewport = scrollRef.current;
    if (!viewport) return;
    const era = initialEra ?? faction?.era ?? 0;
    const left = stageX(era * 2) - 8;
    viewport.scrollLeft = Math.max(0, Math.min(left, viewport.scrollWidth - viewport.clientWidth));
  }, [initialEra, faction?.era]);

  const edges = SPARKS.flatMap((target) =>
    (target.requires ?? []).map((source) => {
      const a = from(source);
      const b = from(target.id);
      const startX = a.x + NODE_W;
      const startY = a.y + NODE_H / 2;
      const endX = b.x;
      const endY = b.y + NODE_H / 2;
      const curve = Math.max(26, (endX - startX) * 0.44);
      const sourceOwned = !!faction?.sparks.includes(source);
      const targetOwned = !!faction?.sparks.includes(target.id);
      const targetCanUnlock = !!faction && canUnlockSpark(faction, target.id);
      const missing = faction ? getMissingTechPrerequisites(faction, target.id) : (target.requires ?? []);
      const selected = selectedId === source || selectedId === target.id;
      const edgeClass = targetOwned && sourceOwned ? 'is-owned'
        : targetCanUnlock && sourceOwned && missing.length === 0 ? 'is-ready'
        : !faction ? 'is-preview'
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

  const missingFor = (id: SparkId) => faction ? getMissingTechPrerequisites(faction, id) : (SPARK_MAP[id].requires ?? []);

  return (
    <div className="tech-tree-scroll" ref={scrollRef} aria-label={L.techTree}>
      <div className="tech-tree-canvas" style={{ width: TREE_WIDTH, height: TREE_HEIGHT }}>
        {ERAS.map((era) => {
          const x = stageX(era.id * 2) - 4;
          const discoveries = SPARKS.filter((tech) => tech.era === era.id);
          const known = faction ? discoveries.filter((tech) => faction.sparks.includes(tech.id)).length : 0;
          const isFuture = !!faction && era.id > faction.era;
          return (
            <div
              key={era.id}
              className="tree-era-band"
              data-era={era.id}
              data-current={faction?.era === era.id}
              data-future={isFuture}
              style={{ left: x, width: NODE_W * 2 + COL_GAP + 8, top: 0, height: TREE_HEIGHT }}
            >
              <div className="tree-era-heading">
                <Miniature art={settlementArt[era.id]} className="tree-era-icon" />
                <div>
                  <strong>{L.eras[era.id].name}</strong>
                  <small>{known}/{discoveries.length}</small>
                </div>
              </div>
            </div>
          );
        })}

        <svg className="tech-edges" width={TREE_WIDTH} height={TREE_HEIGHT} viewBox={`0 0 ${TREE_WIDTH} ${TREE_HEIGHT}`} aria-hidden="true">
          {edges.map((edge) => (
            <g key={edge.key}>
              <path className={`tech-edge ${edge.edgeClass} ${edge.selected ? 'is-highlighted' : ''}`} d={edge.d} />
              <circle cx={edge.endX - 1} cy={edge.endY} r={edge.selected ? 3.7 : 2.9} className={`tech-edge-dot ${edge.edgeClass}`} />
            </g>
          ))}
        </svg>

        {SPARKS.map((tech) => {
          const pos = from(tech.id);
          const owned = !!faction?.sparks.includes(tech.id);
          const missing = missingFor(tech.id);
          const eraAvailable = !!faction && faction.era >= tech.era;
          const available = !!faction && canUnlockSpark(faction, tech.id);
          const reachable = !owned && eraAvailable && missing.length === 0;
          const status = owned ? 'owned' : available ? 'available' : reachable ? 'reachable' : 'locked';
          const name = L.sparks[tech.id].name;
          const cost = faction ? getSparkCost(faction, tech.id) : SPARK_MAP[tech.id].cost;
          return (
            <button
              key={tech.id}
              type="button"
              className={`tech-node ${status} ${selectedId === tech.id ? 'is-selected' : ''}`}
              style={{ left: pos.x, top: pos.y, width: NODE_W, height: NODE_H }}
              onClick={() => onSelect(tech.id)}
              aria-pressed={selectedId === tech.id}
              aria-label={`${name} • ${L.eras[tech.era].name}${owned ? ` • ${L.unlocked}` : ` • ${cost} ${L.lore}`}${missing.length ? ` • ${L.missingPrerequisites}` : ''}`}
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
                <small>
                  {owned ? <><Check size={11} />{L.unlocked}</> : <><LoreIcon className="size-3" />{cost}</>}
                </small>
              </span>
              <span className="tech-node-state" aria-hidden="true">
                {owned ? <Check size={11} strokeWidth={4} /> : status === 'locked' ? <Lock size={10} /> : status === 'available' ? <Sparkles size={10} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
