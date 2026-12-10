import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

type GroupMode = 'all' | 'layer' | 'type';

interface FileBlock {
  id: number;
  label: string;
  layer: 'Client' | 'Backend' | 'Telegram' | 'SQLite';
  fileType: 'Documents' | 'Images' | 'Code & Data' | 'Archives';
  sizeHint: string;
}

const LAYERS: FileBlock['layer'][] = ['Client', 'Backend', 'Telegram', 'SQLite'];
const FILE_TYPES: FileBlock['fileType'][] = ['Documents', 'Images', 'Code & Data', 'Archives'];

function buildBlocks(): FileBlock[] {
  const blocks: FileBlock[] = [];
  for (let i = 0; i < 64; i++) {
    const layer = LAYERS[Math.floor(i / 16)];
    const fileType = FILE_TYPES[i % 4];
    blocks.push({
      id: i + 1,
      label: `Object Block #${String(i + 1).padStart(2, '0')}`,
      layer,
      fileType,
      sizeHint: layer === 'SQLite' ? 'Metadata row (~320 B)' : 'Binary payload shard',
    });
  }
  return blocks;
}

const BLOCKS = buildBlocks();

const COLOR_BY_LAYER: Record<FileBlock['layer'], string> = {
  Client: 'var(--ink)',
  Backend: 'var(--band)',
  Telegram: 'var(--violet-500)',
  SQLite: 'var(--vermilion)',
};

const COLOR_BY_TYPE: Record<FileBlock['fileType'], string> = {
  Documents: 'var(--violet-500)',
  Images: 'var(--vermilion)',
  'Code & Data': 'var(--magenta)',
  Archives: 'var(--ink)',
};

export const HeroArchitectureMatrix: React.FC = () => {
  const [groupMode, setGroupMode] = useState<GroupMode>('all');
  const [hoveredBlock, setHoveredBlock] = useState<FileBlock | null>(null);

  const groupedData = useMemo(() => {
    if (groupMode === 'all') {
      return [{ title: '64 Illustrative Storage Blocks · End-to-End Flow', items: BLOCKS }];
    }
    if (groupMode === 'layer') {
      return LAYERS.map((layer) => ({
        title: layer,
        items: BLOCKS.filter((b) => b.layer === layer),
      }));
    }
    return FILE_TYPES.map((ft) => ({
      title: ft,
      items: BLOCKS.filter((b) => b.fileType === ft),
    }));
  }, [groupMode]);

  return (
    <div className="border p-4 sm:p-5" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--rule)' }}>
        <span className="font-mono-meta text-[11px] font-medium" style={{ color: 'var(--ink-2)' }}>
          Storage Architecture Simulation · Live Flow
        </span>
        <div className="seg-group" role="group" aria-label="Group storage blocks by">
          <button
            type="button"
            className="seg-btn"
            aria-pressed={groupMode === 'all'}
            onClick={() => setGroupMode('all')}
          >
            All
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={groupMode === 'layer'}
            onClick={() => setGroupMode('layer')}
          >
            Layer
          </button>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={groupMode === 'type'}
            onClick={() => setGroupMode('type')}
          >
            Type
          </button>
        </div>
      </div>

      <div className="mt-4 pb-4 border-b" style={{ borderColor: 'var(--rule)' }}>
        <svg
          viewBox="0 0 640 164"
          className="w-full h-auto block"
          role="img"
          aria-label="Animated data flow from Web UI to Flask API, Telegram Channel storage, and SQLite metadata index"
        >
          <line x1="126" y1="54" x2="226" y2="54" stroke="var(--rule)" strokeWidth="1.5" />
          <line x1="376" y1="54" x2="476" y2="54" stroke="var(--rule)" strokeWidth="1.5" />
          <line x1="301" y1="84" x2="301" y2="112" stroke="var(--rule)" strokeWidth="1.5" />

          <motion.rect
            y="49"
            width="10"
            height="10"
            fill="var(--band)"
            animate={{ x: [128, 214, 128] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.rect
            y="49"
            width="10"
            height="10"
            fill="var(--violet-500)"
            animate={{ x: [378, 464, 378] }}
            transition={{ duration: 3.2, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.rect
            x="296"
            width="10"
            height="10"
            fill="var(--vermilion)"
            animate={{ y: [84, 102, 84] }}
            transition={{ duration: 2.4, delay: 0.3, repeat: Infinity, ease: 'easeInOut' }}
          />

          <rect x="8" y="24" width="118" height="60" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.25" />
          <text x="18" y="46" fontSize="10" fontWeight="600" fill="var(--ink-3)">01 CLIENT</text>
          <text x="18" y="66" fontSize="13" fontWeight="600" fill="var(--ink)">Web Interface</text>

          <rect x="226" y="24" width="150" height="60" fill="var(--band)" stroke="var(--ink)" strokeWidth="1.25" />
          <text x="238" y="46" fontSize="10" fontWeight="600" fill="var(--white)" opacity="0.85">02 REST API</text>
          <text x="238" y="66" fontSize="13" fontWeight="600" fill="var(--white)">Flask Backend</text>

          <rect x="476" y="24" width="156" height="60" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.25" />
          <text x="488" y="46" fontSize="10" fontWeight="600" fill="var(--violet-ink)">03 OBJECT STORE</text>
          <text x="488" y="66" fontSize="13" fontWeight="600" fill="var(--ink)">Telegram Channel</text>

          <rect x="210" y="112" width="182" height="44" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.25" />
          <text x="222" y="131" fontSize="10" fontWeight="600" fill="var(--vermilion-ink)">04 METADATA INDEX</text>
          <text x="222" y="147" fontSize="12" fontWeight="600" fill="var(--ink)">SQLite (file_id, owner)</text>
        </svg>
      </div>

      <div className="mt-4">
        <div className={groupMode === 'all' ? 'space-y-2' : 'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
          {groupedData.map((group) => (
            <div key={group.title}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono-meta text-[11px] font-medium" style={{ color: 'var(--ink-2)' }}>
                  {group.title}
                </span>
                <span className="font-mono-meta text-[11px] tabular-nums" style={{ color: 'var(--ink-3)' }}>
                  {group.items.length} units
                </span>
              </div>
              <div
                className="grid gap-[3px]"
                style={{
                  gridTemplateColumns:
                    groupMode === 'all' ? 'repeat(16, minmax(0, 1fr))' : 'repeat(8, minmax(0, 1fr))',
                }}
              >
                {group.items.map((block) => {
                  const fill =
                    groupMode === 'type'
                      ? COLOR_BY_TYPE[block.fileType]
                      : COLOR_BY_LAYER[block.layer];
                  const isActive = hoveredBlock?.id === block.id;
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onMouseEnter={() => setHoveredBlock(block)}
                      onFocus={() => setHoveredBlock(block)}
                      onMouseLeave={() => setHoveredBlock(null)}
                      className="aspect-square w-full cursor-pointer border-0 p-0 transition-transform"
                      style={{
                        background: fill,
                        transform: isActive ? 'scale(1.18)' : 'scale(1)',
                        outline: isActive ? '2px solid var(--ink)' : 'none',
                      }}
                      aria-label={`${block.label}: ${block.layer}, ${block.fileType}`}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t text-[12px]"
          style={{ borderColor: 'var(--rule)' }}
        >
          {hoveredBlock ? (
            <div className="flex flex-wrap items-center gap-2 font-mono-meta">
              <strong style={{ color: 'var(--ink)' }}>{hoveredBlock.label}</strong>
              <span style={{ color: 'var(--ink-3)' }}>·</span>
              <span style={{ color: 'var(--violet-ink)' }}>{hoveredBlock.layer}</span>
              <span style={{ color: 'var(--ink-3)' }}>·</span>
              <span style={{ color: 'var(--ink-2)' }}>{hoveredBlock.fileType}</span>
              <span style={{ color: 'var(--ink-3)' }}>·</span>
              <span style={{ color: 'var(--ink-2)' }}>{hoveredBlock.sizeHint}</span>
            </div>
          ) : (
            <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
              Hover or focus any storage unit above to inspect layer &amp; payload role.
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
