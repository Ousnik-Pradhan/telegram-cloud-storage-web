import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Code2, ExternalLink } from 'lucide-react';
import {
  API_ENDPOINTS_DOC,
  SAMPLE_CATEGORY_BREAKDOWN,
  SAMPLE_HEATMAP_DAYS,
  SAMPLE_HEATMAP_HOURS,
  SAMPLE_UPLOAD_ACTIVITY,
} from '../../data/editorialData';
import { HeroArchitectureMatrix } from '../charts/HeroArchitectureMatrix';
import {
  ActivityHeatmapGrid,
  SizeDistributionBars,
  StackedCategoryBarChart,
  UploadActivityAreaChart,
  WaffleStorageUtilization,
} from '../charts/StorageCharts';
import { ArchitectureSection, RetrievalStackSecuritySections, UploadPipelineSection } from './ArchitectureAndPipelines';
import type { AppView } from '../FolioTopBand';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigateView: (view: AppView) => void;
  onScrollToSection: (id: string) => void;
}

const SAMPLE_SIZE_BUCKETS = [
  { bucket: '< 100 KB', count: 38, totalMB: 1.9 },
  { bucket: '100 KB – 1 MB', count: 34, totalMB: 18.4 },
  { bucket: '1 MB – 10 MB', count: 22, totalMB: 96.2 },
  { bucket: '> 10 MB', count: 6, totalMB: 129.5 },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  onNavigateView,
  onScrollToSection,
}) => {
  const [selectedEndpointIdx, setSelectedEndpointIdx] = useState(0);

  const activeEndpoint = API_ENDPOINTS_DOC[selectedEndpointIdx];

  return (
    <main id="main" className="pt-[40px]">
      <section
        id="overview"
        data-sec-index="0"
        className="spread pt-10 pb-12"
        aria-labelledby="h-hero"
      >
        <div className="spread-container">
          <div
            className="flex flex-wrap items-baseline justify-between gap-3 pb-3 mb-7 border-b"
            style={{ borderColor: 'var(--rule)' }}
          >
            <div className="flex items-center gap-2 text-[17px] tracking-tight" style={{ color: 'var(--ink)' }}>
              <span className="font-semibold">TGCloud</span>
              <span className="h-3.5 w-[1px]" style={{ background: 'var(--ink)' }} aria-hidden="true" />
              <span className="font-normal">Open-Source Telegram Cloud Storage System</span>
            </div>
            <span className="font-mono-meta text-[11px] uppercase tracking-wider" style={{ color: 'var(--ink-3)' }}>
              Flask REST API · Telegram Bot Storage · SQLite Index
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
              className="lg:col-span-6 flex flex-col justify-between gap-6"
            >
              <div>
                <p className="font-mono-meta text-[11px] font-semibold tracking-wider mb-3" style={{ color: 'var(--violet-ink)' }}>
                  OPEN-SOURCE INFRASTRUCTURE / 001
                </p>
                <h1
                  id="h-hero"
                  className="font-normal tracking-[-0.035em] leading-[1.00]"
                  style={{ fontSize: 'var(--t-display)', color: 'var(--ink)', textWrap: 'balance' }}
                >
                  Your files.
                  <br />
                  Your cloud.
                  <br />
                  Powered by Telegram.
                </h1>
                <p
                  className="mt-4 flex flex-wrap items-center gap-2.5 text-[15px] font-semibold tracking-tight"
                  style={{ color: 'var(--violet-ink)' }}
                >
                  <span>Secured</span>
                  <span aria-hidden="true" style={{ color: 'var(--ink-3)' }}>·</span>
                  <span>Free Forever</span>
                </p>
                <p
                  className="mt-2 font-mono-meta text-[12px]"
                  style={{ color: 'var(--ink-3)' }}
                >
                  Made by Ousnik Pradhan
                </p>
              </div>

              <div className="space-y-5">
                <hr className="border-0 border-t" style={{ borderColor: 'var(--ink)' }} />
                <p className="leading-[1.45] max-w-[46ch]" style={{ fontSize: 'var(--t-lede)', color: 'var(--ink)' }}>
                  An open-source cloud storage system that uses Telegram as its underlying storage
                  infrastructure, providing a custom, accessible interface for uploading, managing,
                  and downloading your files.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onScrollToSection('architecture')}
                    className="folio-btn folio-btn--ink"
                  >
                    <span>Explore the project</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateView(isAuthenticated ? 'dashboard' : 'login')}
                    className="folio-btn folio-btn--primary"
                  >
                    <span>{isAuthenticated ? 'Open cloud storage' : 'Access cloud storage'}</span>
                  </button>

                  <a
                    href="https://github.com/Ousnik-Pradhan/telegram-cloud-storage-web"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="folio-btn folio-btn--outline no-underline"
                  >
                    <Code2 className="h-4 w-4" />
                    <span>View on GitHub</span>
                  </a>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.2, 0, 0, 1] }}
              className="lg:col-span-6"
            >
              <HeroArchitectureMatrix />
            </motion.div>
          </div>

          <div
            className="mt-10 border-t border-b grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            style={{ borderTopColor: 'var(--ink)', borderBottomColor: 'var(--rule)' }}
            aria-label="Core technical specifications"
          >
            {[
              {
                title: 'Open-Source',
                sub: 'Auditable full-stack architecture with replaceable REST API layer',
                meta: 'Architecture · Modular',
              },
              {
                title: 'Telegram API',
                sub: 'Private channel binary storage via authenticated Bot API relay',
                meta: 'Storage Driver · Bot API',
              },
              {
                title: 'Python / Flask',
                sub: 'Server-side authentication, file validation, and ownership checks',
                meta: 'Backend · REST API',
              },
              {
                title: 'SQLite',
                sub: 'Transactional metadata index for file IDs, sizes, and user ownership',
                meta: 'Database · Relational',
              },
            ].map((spec, idx) => (
              <div
                key={spec.title}
                className={`py-5 px-0 sm:px-5 ${idx < 3 ? 'lg:border-r' : ''} border-b lg:border-b-0`}
                style={{ borderColor: 'var(--rule)' }}
              >
                <div className="font-mono-meta text-[11px] mb-2" style={{ color: 'var(--violet-ink)' }}>
                  {spec.meta}
                </div>
                <div
                  className="font-normal tracking-[-0.03em] leading-none mb-2"
                  style={{ fontSize: 'clamp(28px, 2.8vw, 40px)', color: 'var(--ink)' }}
                >
                  {spec.title}
                </div>
                <p className="text-[13px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                  {spec.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ArchitectureSection />
      <UploadPipelineSection />
      <RetrievalStackSecuritySections />

      <section
        id="analytics"
        data-sec-index="6"
        className="spread spread--spined"
        aria-labelledby="h-analytics"
      >
        <div className="spread-container">
          <div className="pb-6 mb-8 border-b flex flex-wrap items-end justify-between gap-4" style={{ borderColor: 'var(--ink)' }}>
            <div>
              <p className="font-mono-meta text-[11px] font-medium mb-2" style={{ color: 'var(--ink-3)' }}>
                Section 06 — Interactive Storage Analytics (Sample Dataset)
              </p>
              <h2
                id="h-analytics"
                className="font-normal tracking-[-0.028em] leading-[1.06]"
                style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)' }}
              >
                Inspect file distribution, size tiers &amp; activity.
              </h2>
            </div>
            <span
              className="font-mono-meta text-[11px] border px-2.5 py-1"
              style={{ borderColor: 'var(--ink)', color: 'var(--ink)' }}
            >
              Illustrative Sample Dataset (n = 100 sample records)
            </span>
          </div>

          <div className="spread-grid">
            <div className="page-left space-y-10">
              <div>
                <h3 className="text-[18px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                  1. File Distribution by Type
                </h3>
                <StackedCategoryBarChart
                  data={SAMPLE_CATEGORY_BREAKDOWN.map((c) => ({
                    category: c.category,
                    count: c.count,
                    sizeMB: c.sizeMB,
                    sharePercent: c.share,
                  }))}
                  sourceLabel="Sample Dataset · Illustrative breakdown (live dashboard uses authenticated user data)"
                />
              </div>

              <div>
                <h3 className="text-[18px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                  2. Storage Share by Primary Category
                </h3>
                <WaffleStorageUtilization
                  primaryLabel="Documents + Images"
                  percentValue={62}
                  caption="Combined share of indexed files in the illustrative sample repository."
                />
              </div>

              <div>
                <h3 className="text-[18px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                  3. Upload Size Distribution
                </h3>
                <SizeDistributionBars
                  buckets={SAMPLE_SIZE_BUCKETS}
                  sourceLabel="Sample Dataset · Payload size tiers"
                />
              </div>
            </div>

            <div className="page-right space-y-10">
              <div>
                <h3 className="text-[18px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                  4. Upload &amp; Download Activity Over Time
                </h3>
                <UploadActivityAreaChart
                  data={SAMPLE_UPLOAD_ACTIVITY.map((d) => ({
                    label: d.day,
                    uploads: d.documents + d.images,
                    downloads: d.code + 2,
                    volumeMB: d.totalMB,
                  }))}
                  sourceLabel="Sample Dataset · 7-day illustrative activity curve"
                />
              </div>

              <div>
                <h3 className="text-[18px] font-semibold mb-3" style={{ color: 'var(--ink)' }}>
                  5. Category Activity Heatmap (UTC Windows)
                </h3>
                <ActivityHeatmapGrid
                  hours={SAMPLE_HEATMAP_HOURS}
                  rows={SAMPLE_HEATMAP_DAYS}
                  sourceLabel="Sample Dataset · Illustrative operation density"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="documentation"
        data-sec-index="7"
        className="spread"
        aria-labelledby="h-docs"
      >
        <div className="spread-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="font-mono-meta text-[11px] font-medium mb-3" style={{ color: 'var(--ink-3)' }}>
                Section 07 — API Contracts &amp; Backend Integration
              </p>
              <h2
                id="h-docs"
                className="font-normal tracking-[-0.028em] leading-[1.06] mb-5"
                style={{ fontSize: 'var(--t-h2)', color: 'var(--ink)', textWrap: 'balance' }}
              >
                Clean REST contracts ready for Flask &amp; SQLite.
              </h2>
              <p className="text-[15px] leading-relaxed mb-5" style={{ color: 'var(--ink-2)' }}>
                The frontend client targets a unified REST surface configured via{' '}
                <code className="font-mono-meta text-[13px]">VITE_API_BASE_URL</code>. Every upload,
                download, preview, and account session passes directly through authenticated API routes.
              </p>

              <div className="border p-4 space-y-2" style={{ borderColor: 'var(--ink)', background: 'var(--paper-raised)' }}>
                <div className="font-mono-meta text-[11px] font-semibold" style={{ color: 'var(--violet-ink)' }}>
                  Selected Endpoint Contract
                </div>
                <div className="font-mono-meta text-[14px] font-semibold" style={{ color: 'var(--ink)' }}>
                  {activeEndpoint.method} {activeEndpoint.path}
                </div>
                <p className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                  {activeEndpoint.purpose}
                </p>
                <div className="pt-2 space-y-1.5">
                  <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                    Request:
                  </div>
                  <pre
                    className="m-0 border p-2.5 font-mono-meta text-[11px] overflow-x-auto whitespace-pre-wrap"
                    style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)' }}
                  >
                    {activeEndpoint.requestExample}
                  </pre>
                  <div className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                    Response:
                  </div>
                  <pre
                    className="m-0 border p-2.5 font-mono-meta text-[11px] overflow-x-auto whitespace-pre-wrap"
                    style={{ borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)' }}
                  >
                    {activeEndpoint.responseExample}
                  </pre>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-x-auto border-t" style={{ borderColor: 'var(--ink)' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Method</th>
                      <th>Endpoint</th>
                      <th>Auth</th>
                      <th>Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {API_ENDPOINTS_DOC.map((ep, idx) => {
                      const selected = idx === selectedEndpointIdx;
                      return (
                        <tr
                          key={ep.path}
                          onClick={() => setSelectedEndpointIdx(idx)}
                          className="cursor-pointer"
                          style={selected ? { background: 'var(--paper-raised)' } : undefined}
                        >
                          <td>
                            <span
                              className="font-mono-meta text-[11px] font-semibold"
                              style={{
                                color:
                                  ep.method === 'DELETE'
                                    ? 'var(--vermilion-ink)'
                                    : ep.method === 'POST'
                                      ? 'var(--violet-ink)'
                                      : 'var(--ink)',
                              }}
                            >
                              {ep.method}
                            </span>
                          </td>
                          <td className="font-mono-meta text-[12px] font-medium whitespace-nowrap">
                            {ep.path}
                          </td>
                          <td className="font-mono-meta text-[11px] whitespace-nowrap" style={{ color: 'var(--ink-3)' }}>
                            {ep.auth}
                          </td>
                          <td className="text-[13px]" style={{ color: 'var(--ink-2)' }}>
                            {ep.purpose}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="py-14" style={{ background: 'var(--paper)' }}>
        <div className="spread-container">
          <div className="border-t pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8" style={{ borderColor: 'var(--ink)' }}>
            <div>
              <div className="text-[16px] font-semibold mb-2" style={{ color: 'var(--ink)' }}>
                TGCloud · Open-Source Telegram Cloud Storage
              </div>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                An open-source cloud storage system using Telegram Bot API as an underlying binary
                storage layer paired with a Flask/SQLite metadata engine and editorial dashboard.
              </p>
            </div>

            <div>
              <div className="font-mono-meta text-[11px] uppercase tracking-wider mb-3" style={{ color: 'var(--ink-3)' }}>
                Navigation
              </div>
              <ul className="space-y-1.5 text-[13px] list-none p-0 m-0">
                <li>
                  <button type="button" onClick={() => onScrollToSection('architecture')} className="bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: 'var(--ink)' }}>
                    01. System Architecture
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onScrollToSection('uploads')} className="bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: 'var(--ink)' }}>
                    02. Upload Pipeline
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onScrollToSection('security')} className="bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: 'var(--ink)' }}>
                    05. Security &amp; Privacy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onScrollToSection('documentation')} className="bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: 'var(--ink)' }}>
                    07. REST API Contracts
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="font-mono-meta text-[11px] uppercase tracking-wider mb-3" style={{ color: 'var(--ink-3)' }}>
                Open-Source &amp; Contributions
              </div>
              <p className="text-[13px] leading-relaxed mb-2" style={{ color: 'var(--ink-2)' }}>
                Built in the open so engineers can inspect every security boundary, customize the
                SQLite schema, or self-host their own private Telegram storage gateway.
              </p>
              <p className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-3)' }}>
                Repository:{' '}
                <a
                  href="https://github.com/Ousnik-Pradhan/telegram-cloud-storage-web"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:opacity-80 break-all"
                  style={{ color: 'var(--violet-ink)' }}
                >
                  github.com/Ousnik-Pradhan/telegram-cloud-storage-web
                </a>
                <br />
                License: [Open-source license placeholder]
              </p>
            </div>

            <div>
              <div className="font-mono-meta text-[11px] uppercase tracking-wider mb-3" style={{ color: 'var(--ink-3)' }}>
                Contribute &amp; Access
              </div>
              <p className="text-[13px] leading-relaxed mb-3" style={{ color: 'var(--ink-2)' }}>
                Fork the repository, configure <code className="font-mono-meta text-[11px]">TELEGRAM_BOT_TOKEN</code>{' '}
                server-side, and submit pull requests for storage drivers or chart modules.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateView(isAuthenticated ? 'dashboard' : 'register')}
                  className="folio-btn folio-btn--ink"
                >
                  <span>{isAuthenticated ? 'Dashboard' : 'Create Account'}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div
            className="mt-10 pt-5 border-t flex flex-wrap items-center justify-between gap-3 text-[12px]"
            style={{ borderColor: 'var(--rule)', color: 'var(--ink-3)' }}
          >
            <span>Open-Source Telegram Cloud Storage System · Made by Ousnik Pradhan</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="bg-transparent border-0 p-0 cursor-pointer font-medium hover:underline"
              style={{ color: 'var(--violet-ink)' }}
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
};
