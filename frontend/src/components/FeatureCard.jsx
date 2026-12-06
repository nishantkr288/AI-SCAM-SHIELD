import { ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function FeatureCard({
  icon: Icon,
  title,
  description,
  tag,
  accentColor = '#00D4FF',
  learnMoreLabel = 'Learn More',
  onLearnMore,
  featured = false,
  index = 0,
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className={`group relative flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 sm:p-7 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[0_18px_40px_rgba(0,0,0,0.22)] ${
        featured ? 'md:col-span-2 lg:col-span-1 ring-1 ring-[var(--primary)]/15' : ''
      }`}
    >
      {/* Top gradient hairline */}
      <div
        className="pointer-events-none absolute inset-x-6 top-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)`,
        }}
      />

      <div>
        <div className="flex items-center justify-between gap-3 mb-5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-xl border transition-transform duration-300 group-hover:scale-105"
            style={{
              backgroundColor: `${accentColor}14`,
              borderColor: `${accentColor}38`,
              color: accentColor,
            }}
          >
            {Icon && <Icon className="h-6 w-6" strokeWidth={1.85} />}
          </div>

          {tag && (
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)]/80 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
              {tag}
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
          {title}
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>

      <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between">
        <button
          type="button"
          onClick={onLearnMore}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:opacity-80 transition-opacity cursor-pointer"
        >
          <span>{learnMoreLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </motion.article>
  );
}
