import AnimatedBackground from './AnimatedBackground';
import SecurityBadge from './SecurityBadge';

export default function PageHeader({ badge, title, subtitle, icon }) {
  return (
    <section className="relative overflow-hidden border-b border-[var(--border)] bg-[var(--background-secondary)]/55 py-14 sm:py-20">
      <AnimatedBackground variant="subpage" />
      <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
        {badge && (
          <div className="mb-4 flex justify-center">
            <SecurityBadge icon={icon} label={badge} tone="primary" />
          </div>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.12]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 mx-auto max-w-2xl text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}
