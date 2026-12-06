import PageHeader from './PageHeader';
import GlassCard from './GlassCard';

export default function LegalPageLayout({
  icon,
  badge,
  title,
  subtitle,
  lastUpdated = 'December 6, 2026',
  sections = [],
}) {
  return (
    <>
      <PageHeader icon={icon} badge={badge} title={title} subtitle={subtitle} />

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/70 px-5 py-3 text-xs text-[var(--text-secondary)]">
            <span>
              <strong className="text-[var(--text-primary)]">Last Updated:</strong>{' '}
              {lastUpdated}
            </span>
            <span>AI Scam Shield Legal &amp; Compliance Documentation</span>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Table of Contents */}
            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-24">
                <GlassCard className="p-5 sm:p-6">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                    Table of Contents
                  </h2>
                  <nav aria-label="Legal document sections" className="mt-4">
                    <ul className="space-y-2 text-xs sm:text-sm max-h-[65vh] overflow-y-auto pr-1">
                      {sections.map((sec) => (
                        <li key={sec.id}>
                          <a
                            href={`#${sec.id}`}
                            className="block rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--primary)] transition-colors"
                          >
                            {sec.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </GlassCard>
              </div>
            </aside>

            {/* Content Sections */}
            <div className="lg:col-span-8 space-y-5">
              {sections.map((sec) => (
                <GlassCard
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-24 p-6 sm:p-7"
                >
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {sec.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
                    {Array.isArray(sec.paragraphs)
                      ? sec.paragraphs.map((p, idx) => <p key={idx}>{p}</p>)
                      : <p>{sec.body}</p>}
                    {Array.isArray(sec.bullets) && sec.bullets.length > 0 ? (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm">
                        {sec.bullets.map((b, idx) => (
                          <li key={idx}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
