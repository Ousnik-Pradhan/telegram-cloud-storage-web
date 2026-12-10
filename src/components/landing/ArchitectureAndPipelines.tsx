import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  ARCHITECTURE_NODES,
  RETRIEVAL_PIPELINE_STEPS,
  SECURITY_CONTROLS,
  SQLITE_SCHEMA_FIELDS,
  TECH_STACK_ITEMS,
  UPLOAD_PIPELINE_STEPS,
  type ArchitectureNode,
} from '../../data/editorialData';
import { ExpandableDataTable } from '../ExpandableDataTable';

export const ArchitectureSection: React.FC = () => {
  const [activeNode, setActiveNode] = useState<ArchitectureNode>(ARCHITECTURE_NODES[2]);

  return (
    <section
      id="architecture"
      data-sec-index="1"
      className="spread spread--spined"
      aria-labelledby="h-arch"
    >
      <div className="spread-container">
        <div className="spread-grid">
          <div className="page-left">
            <p className="font-mono-meta text-[11px] font-medium mb-3" style={{ color: 'var(--ink-3)' }}>
              Section 01 — Architecture
            </p>
            <h2
              id="h-arch"
              className="font-normal tracking-[-0.028em] leading-[1.06] mb-5"
              style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)', textWrap: 'balance' }}
            >
              Binary bytes in Telegram. Relational index in SQLite.
            </h2>
            <hr className="border-0 border-t my-5" style={{ borderColor: 'var(--ink)' }} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[15px] leading-relaxed mb-6" style={{ color: 'var(--ink-2)' }}>
              <p>
                The system separates raw binary object storage from relational metadata indexing.
                Uploaded files pass through the Flask REST API to a private Telegram storage channel,
                avoiding third-party object bucket lock-in.
              </p>
              <p>
                Every user record, folder relationship, Telegram file pointer, message ID, payload
                size, and upload timestamp is persisted in a local SQLite database governed by strict
                ownership checks.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 border" style={{ borderColor: 'var(--ink)' }}>
              <div className="p-4 border-b sm:border-b-0 sm:border-r" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                <div className="font-mono-meta text-[11px] font-semibold mb-1" style={{ color: 'var(--violet-ink)' }}>
                  Object Storage Layer
                </div>
                <div className="text-[15px] font-semibold mb-1.5" style={{ color: 'var(--ink)' }}>
                  Private Telegram Channel
                </div>
                <p className="text-[13px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                  Stores actual file bytes via the Telegram Bot API. No public invite link exists;
                  only the backend bot token can read or write channel messages.
                </p>
              </div>
              <div className="p-4" style={{ background: 'var(--paper-raised)' }}>
                <div className="font-mono-meta text-[11px] font-semibold mb-1" style={{ color: 'var(--vermilion-ink)' }}>
                  Metadata Storage Layer
                </div>
                <div className="text-[15px] font-semibold mb-1.5" style={{ color: 'var(--ink)' }}>
                  SQLite Relational Index
                </div>
                <p className="text-[13px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                  Stores user credentials, file names, Telegram file IDs, message references, byte
                  sizes, timestamps, and per-user ownership foreign keys.
                </p>
              </div>
            </div>
          </div>

          <div className="page-right">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-medium" style={{ color: 'var(--ink)' }}>
                Interactive System Topology (hover or select any node)
              </span>
              <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                6 Nodes
              </span>
            </div>

            <div className="border p-4" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4 items-center">
                <div className="flex flex-col items-stretch gap-2">
                  {ARCHITECTURE_NODES.slice(0, 5).map((node, idx) => {
                    const selected = activeNode.id === node.id;
                    return (
                      <React.Fragment key={node.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveNode(node)}
                          onClick={() => setActiveNode(node)}
                          className="w-full text-left border px-3.5 py-2.5 cursor-pointer transition-colors flex items-center justify-between gap-3"
                          style={{
                            borderColor: selected ? 'var(--ink)' : 'var(--rule)',
                            background: selected ? 'var(--band)' : 'var(--paper)',
                            color: selected ? 'var(--white)' : 'var(--ink)',
                          }}
                        >
                          <div className="min-w-0">
                            <div className="font-mono-meta text-[10px] opacity-80">
                              {node.step} · {node.layer}
                            </div>
                            <div className="text-[14px] font-semibold truncate">{node.label}</div>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                        </button>
                        {idx < 4 && (
                          <div className="flex justify-center" aria-hidden="true">
                            <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                              ↓
                            </span>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>

                <div className="flex flex-col items-stretch">
                  <div
                    className="hidden md:flex items-center gap-2 font-mono-meta text-[11px] mb-2"
                    style={{ color: 'var(--vermilion-ink)' }}
                  >
                    <span>←→ Flask R/W Branch</span>
                  </div>
                  {(() => {
                    const dbNode = ARCHITECTURE_NODES[5];
                    const selected = activeNode.id === dbNode.id;
                    return (
                      <button
                        type="button"
                        onMouseEnter={() => setActiveNode(dbNode)}
                        onClick={() => setActiveNode(dbNode)}
                        className="w-full text-left border p-4 cursor-pointer transition-colors"
                        style={{
                          borderColor: selected ? 'var(--ink)' : 'var(--vermilion)',
                          background: selected ? 'var(--vermilion)' : 'var(--paper)',
                          color: selected ? 'var(--white)' : 'var(--ink)',
                        }}
                      >
                        <div className="font-mono-meta text-[10px] opacity-85 mb-1">
                          {dbNode.step} · {dbNode.layer}
                        </div>
                        <div className="text-[15px] font-semibold mb-2">{dbNode.label}</div>
                        <ul className="text-[12px] space-y-1 list-none p-0 m-0 opacity-90">
                          <li>· User information</li>
                          <li>· File names &amp; IDs</li>
                          <li>· Telegram message refs</li>
                          <li>· Sizes &amp; timestamps</li>
                          <li>· Ownership user_id</li>
                        </ul>
                      </button>
                    );
                  })()}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--rule)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {activeNode.step}. {activeNode.label}
                  </span>
                  <span className="font-mono-meta text-[11px]" style={{ color: 'var(--violet-ink)' }}>
                    {activeNode.trustBoundary}
                  </span>
                </div>
                <p className="text-[13px] mb-2" style={{ color: 'var(--ink-2)' }}>
                  {activeNode.role}
                </p>
                <ul className="grid grid-cols-1 gap-1 text-[12px] list-none p-0 m-0" style={{ color: 'var(--ink-2)' }}>
                  {activeNode.responsibilities.map((item) => (
                    <li key={item}>— {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <ExpandableDataTable
              caption="SQLite relational metadata schema separating ownership index from Telegram binary storage."
              sourceLabel="Schema Reference · users & files tables"
              rows={SQLITE_SCHEMA_FIELDS}
              csvFilename="sqlite-metadata-schema.csv"
              columns={[
                { key: 'table', label: 'Table', render: (r) => <span className="font-mono-meta">{r.table}</span>, csvValue: (r) => r.table },
                { key: 'column', label: 'Column', render: (r) => <span className="font-mono-meta font-semibold">{r.column}</span>, csvValue: (r) => r.column },
                { key: 'type', label: 'SQLite Type', render: (r) => <span className="font-mono-meta text-[11px]">{r.type}</span>, csvValue: (r) => r.type },
                { key: 'purpose', label: 'Role', render: (r) => r.purpose, csvValue: (r) => r.purpose },
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export const UploadPipelineSection: React.FC = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % UPLOAD_PIPELINE_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const current = UPLOAD_PIPELINE_STEPS[activeStep];
  const nodeIndexForStep = [0, 0, 1, 1, 2, 3, 0][activeStep] ?? 0;

  return (
    <section
      id="uploads"
      data-sec-index="2"
      className="spread spread--spined"
      aria-labelledby="h-uploads"
    >
      <div className="spread-container">
        <div className="spread-grid">
          <div className="page-left lg:sticky lg:top-[64px]">
            <p className="font-mono-meta text-[11px] font-medium mb-3" style={{ color: 'var(--ink-3)' }}>
              Section 02 — How File Uploads Work
            </p>
            <h2
              id="h-uploads"
              className="font-normal tracking-[-0.028em] leading-[1.06] mb-5"
              style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)', textWrap: 'balance' }}
            >
              Seven deterministic steps from dropzone to channel index.
            </h2>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((v) => !v)}
                  className="seg-btn"
                  aria-pressed={isPlaying}
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{isPlaying ? 'Pause animation' : 'Play animation'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStep(0);
                  }}
                  className="seg-btn"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
              <span className="font-mono-meta text-[11px] tabular-nums" style={{ color: 'var(--violet-ink)' }}>
                Step 0{current.step} / 07
              </span>
            </div>

            <div className="border p-4" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
              <svg viewBox="0 0 560 150" className="w-full h-auto block" role="img" aria-label="Animated upload pipeline">
                <line x1="70" y1="62" x2="490" y2="62" stroke="var(--rule)" strokeWidth="2" />
                {[
                  { x: 20, label: 'Browser UI', sub: '01 Client' },
                  { x: 155, label: 'Flask API', sub: '02 Auth' },
                  { x: 290, label: 'Telegram', sub: '03 Channel' },
                  { x: 425, label: 'SQLite', sub: '04 Index' },
                ].map((box, idx) => {
                  const active = idx === nodeIndexForStep;
                  return (
                    <g key={box.label}>
                      <rect
                        x={box.x}
                        y="32"
                        width="115"
                        height="60"
                        fill={active ? 'var(--band)' : 'var(--paper)'}
                        stroke="var(--ink)"
                        strokeWidth={active ? '2' : '1'}
                      />
                      <text
                        x={box.x + 12}
                        y="54"
                        fontSize="10"
                        fontWeight="600"
                        fill={active ? 'var(--white)' : 'var(--ink-3)'}
                      >
                        {box.sub}
                      </text>
                      <text
                        x={box.x + 12}
                        y="74"
                        fontSize="13"
                        fontWeight="600"
                        fill={active ? 'var(--white)' : 'var(--ink)'}
                      >
                        {box.label}
                      </text>
                    </g>
                  );
                })}

                <motion.g
                  animate={{ x: [56, 192, 326, 462][nodeIndexForStep] }}
                  transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
                >
                  <rect x="0" y="106" width="44" height="22" fill="var(--vermilion)" stroke="var(--ink)" strokeWidth="1" />
                  <text x="22" y="121" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--white)">
                    FILE
                  </text>
                </motion.g>
              </svg>

              <div className="mt-3 pt-3 border-t" style={{ borderColor: 'var(--rule)' }}>
                <div className="text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
                  0{current.step}. {current.title}
                </div>
                <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                  {current.summary}
                </p>
                <div
                  className="mt-2 border px-3 py-2 font-mono-meta text-[11px] overflow-x-auto"
                  style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--violet-ink)' }}
                >
                  {current.payloadPreview}
                </div>
              </div>
            </div>
          </div>

          <div className="page-right">
            <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
              {UPLOAD_PIPELINE_STEPS.map((step, idx) => {
                const isActive = idx === activeStep;
                return (
                  <button
                    key={step.step}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setActiveStep(idx);
                    }}
                    className="w-full text-left border-b py-4 px-3 cursor-pointer transition-colors block"
                    style={{
                      borderColor: 'var(--rule)',
                      background: isActive ? 'var(--paper-raised)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span
                        className="font-mono-meta text-[11px] font-semibold"
                        style={{ color: isActive ? 'var(--violet-ink)' : 'var(--ink-3)' }}
                      >
                        Step 0{step.step} · {step.actor}
                      </span>
                      {isActive && (
                        <span className="font-mono-meta text-[11px]" style={{ color: 'var(--vermilion-ink)' }}>
                          Active Stage
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[17px] font-semibold leading-snug"
                      style={{ color: isActive ? 'var(--ink)' : 'var(--ink-2)' }}
                    >
                      {step.title}
                    </div>
                    <p className="mt-1 text-[14px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                      {step.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const RetrievalStackSecuritySections: React.FC = () => {
  const [selectedRetrievalStep, setSelectedRetrievalStep] = useState(0);
  const [stackFilter, setStackFilter] = useState<'All' | 'Backend' | 'Storage' | 'Database' | 'Frontend'>('All');

  const filteredStack =
    stackFilter === 'All'
      ? TECH_STACK_ITEMS
      : TECH_STACK_ITEMS.filter((item) => item.layer === stackFilter);

  return (
    <>
      <section
        id="retrieval"
        data-sec-index="3"
        className="spread spread--spined"
        aria-labelledby="h-retrieval"
      >
        <div className="spread-container">
          <div className="spread-grid">
            <div className="page-left">
              <p className="font-mono-meta text-[11px] font-medium mb-3" style={{ color: 'var(--ink-3)' }}>
                Section 03 — File Retrieval
              </p>
              <h2
                id="h-retrieval"
                className="font-normal tracking-[-0.028em] leading-[1.06] mb-5"
                style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)', textWrap: 'balance' }}
              >
                Verified ownership before every download stream.
              </h2>
              <hr className="border-0 border-t my-5" style={{ borderColor: 'var(--ink)' }} />
              <p className="text-[15px] leading-relaxed mb-5" style={{ color: 'var(--ink-2)' }}>
                Retrieving a file reverses the upload path while tightening access verification. The
                client never receives a raw Telegram URL or bot credential; instead, Flask confirms
                session ownership in SQLite, resolves the file stream via Telegram Bot API, and proxies
                the bytes with safe download headers.
              </p>

              <div className="border-t" style={{ borderColor: 'var(--rule)' }}>
                {RETRIEVAL_PIPELINE_STEPS.map((st, idx) => {
                  const active = idx === selectedRetrievalStep;
                  return (
                    <button
                      key={st.step}
                      type="button"
                      onClick={() => setSelectedRetrievalStep(idx)}
                      className="w-full text-left border-b py-3 px-3 cursor-pointer transition-colors"
                      style={{
                        borderColor: 'var(--rule)',
                        background: active ? 'var(--paper-raised)' : 'transparent',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-meta text-[11px]" style={{ color: active ? 'var(--violet-ink)' : 'var(--ink-3)' }}>
                          0{st.step} · {st.actor}
                        </span>
                      </div>
                      <div className="text-[15px] font-semibold mt-0.5" style={{ color: 'var(--ink)' }}>
                        {st.title}
                      </div>
                      <p className="text-[13px] mt-1" style={{ color: 'var(--ink-2)' }}>
                        {st.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="page-right">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[14px] font-medium" style={{ color: 'var(--ink)' }}>
                  Retrieval Authorization Gates (Select stage on left)
                </span>
                <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                  4 Stages
                </span>
              </div>

              <div className="grid grid-cols-4 border-b-[1.5px] h-[250px] items-end" style={{ borderColor: 'var(--ink)' }}>
                {RETRIEVAL_PIPELINE_STEPS.map((st, idx) => {
                  const active = idx === selectedRetrievalStep;
                  const heights = ['42%', '74%', '88%', '62%'];
                  const fills = ['var(--ink)', 'var(--band)', 'var(--violet-500)', 'var(--vermilion)'];
                  return (
                    <button
                      key={st.step}
                      type="button"
                      onClick={() => setSelectedRetrievalStep(idx)}
                      className="h-full flex items-end bg-transparent border-0 p-0 cursor-pointer"
                      aria-pressed={active}
                    >
                      <div
                        className="w-full flex flex-col justify-between p-2.5 transition-all"
                        style={{
                          height: heights[idx],
                          background: fills[idx],
                          opacity: active ? 1 : 0.68,
                          outline: active ? '2px solid var(--ink)' : 'none',
                          outlineOffset: '-2px',
                        }}
                      >
                        <span className="font-mono-meta text-[24px] sm:text-[34px] font-medium leading-none" style={{ color: 'var(--white)' }}>
                          0{st.step}
                        </span>
                        <span className="text-[11px] font-medium leading-tight" style={{ color: 'var(--white)' }}>
                          {st.actor}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border p-4" style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}>
                <div className="font-mono-meta text-[11px] mb-1" style={{ color: 'var(--violet-ink)' }}>
                  Selected Gate · Stage 0{RETRIEVAL_PIPELINE_STEPS[selectedRetrievalStep].step}
                </div>
                <div className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                  {RETRIEVAL_PIPELINE_STEPS[selectedRetrievalStep].title}
                </div>
                <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-2)' }}>
                  {RETRIEVAL_PIPELINE_STEPS[selectedRetrievalStep].summary}
                </p>
                <div className="mt-2 font-mono-meta text-[11px] border px-2.5 py-1.5 overflow-x-auto" style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)' }}>
                  {RETRIEVAL_PIPELINE_STEPS[selectedRetrievalStep].payloadPreview}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="stack"
        data-sec-index="4"
        className="spread"
        aria-labelledby="h-stack"
      >
        <div className="spread-container">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b" style={{ borderColor: 'var(--ink)' }}>
            <div>
              <p className="font-mono-meta text-[11px] font-medium mb-2" style={{ color: 'var(--ink-3)' }}>
                Section 04 — Technology Stack
              </p>
              <h2
                id="h-stack"
                className="font-normal tracking-[-0.028em] leading-[1.06]"
                style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)' }}
              >
                Minimal dependencies, explicit boundaries.
              </h2>
            </div>

            <div className="seg-group" role="group" aria-label="Filter technology stack by layer">
              {(['All', 'Backend', 'Storage', 'Database', 'Frontend'] as const).map((layer) => (
                <button
                  key={layer}
                  type="button"
                  className="seg-btn"
                  aria-pressed={stackFilter === layer}
                  onClick={() => setStackFilter(layer)}
                >
                  {layer}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-t border-l" style={{ borderColor: 'var(--rule)' }}>
            {filteredStack.map((item) => (
              <div
                key={item.id}
                className="p-5 border-r border-b flex flex-col justify-between gap-4"
                style={{ borderColor: 'var(--rule)', background: 'var(--paper-raised)' }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono-meta text-[11px] font-semibold" style={{ color: 'var(--violet-ink)' }}>
                      {item.layer}
                    </span>
                    <span className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                      {item.interfaces}
                    </span>
                  </div>
                  <h3 className="text-[18px] font-semibold mb-1.5" style={{ color: 'var(--ink)' }}>
                    {item.name}
                  </h3>
                  <div className="text-[13px] font-medium mb-2" style={{ color: 'var(--ink-2)' }}>
                    {item.role}
                  </div>
                  <p className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                    {item.rationale}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="security"
        data-sec-index="5"
        className="spread spread--spined"
        aria-labelledby="h-security"
      >
        <div className="spread-container">
          <div className="spread-grid">
            <div className="page-left">
              <p className="font-mono-meta text-[11px] font-medium mb-3" style={{ color: 'var(--ink-3)' }}>
                Section 05 — Security &amp; Privacy
              </p>
              <h2
                id="h-security"
                className="font-normal tracking-[-0.028em] leading-[1.06] mb-5"
                style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)', textWrap: 'balance' }}
              >
                Server-side secrets, strict ownership, honest scope.
              </h2>
              <hr className="border-0 border-t my-5" style={{ borderColor: 'var(--ink)' }} />
              <div className="space-y-4 text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                <p>
                  Because Telegram Bot Tokens grant write and read access to the private storage
                  channel, tokens are isolated strictly on the backend server via environment
                  variables and never appear in frontend source code or network headers.
                </p>
                <p>
                  All upload and download requests require an authenticated session verified against
                  salted password hashes. Before streaming any file, the backend checks that the
                  authenticated user matches the file&apos;s owner ID in SQLite.
                </p>
              </div>

              <div
                className="mt-6 border p-4"
                style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}
              >
                <div className="flex items-center gap-2 text-[13px] font-semibold mb-1.5" style={{ color: 'var(--ink)' }}>
                  <ShieldCheck className="h-4 w-4" style={{ color: 'var(--violet-ink)' }} />
                  <span>Architectural Disclosure</span>
                </div>
                <p className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                  This architecture enforces transport TLS, salted password hashing, server-side bot
                  isolation, and per-user download authorization. It does not claim client-side
                  zero-knowledge end-to-end encryption unless an external client encryption layer is
                  configured.
                </p>
              </div>
            </div>

            <div className="page-right">
              <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
                {SECURITY_CONTROLS.map((ctrl, idx) => (
                  <div
                    key={ctrl.id}
                    className="py-4 border-b grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-2"
                    style={{ borderColor: 'var(--rule)' }}
                  >
                    <div className="font-mono-meta text-[11px] font-semibold pt-0.5" style={{ color: 'var(--violet-ink)' }}>
                      0{idx + 1} · {ctrl.layer}
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold" style={{ color: 'var(--ink)' }}>
                        {ctrl.title}
                      </div>
                      <p className="mt-1 text-[13px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                        {ctrl.summary}
                      </p>
                      <div className="mt-1.5 font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                        Mechanism: {ctrl.mechanism}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
