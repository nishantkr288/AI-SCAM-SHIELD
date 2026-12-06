import { motion } from 'framer-motion';

export default function WorkflowStep({
  number,
  title,
  description,
  icon: Icon,
  isLast = false,
  index = 0,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, delay: index * 0.08 }}
      className="relative flex flex-col"
    >
      {/* Desktop horizontal connector */}
      {!isLast && (
        <div
          className="hidden lg:block absolute top-7 left-[calc(50%+2.25rem)] right-[calc(-50%+2.25rem)] h-[2px] overflow-hidden"
          aria-hidden="true"
        >
          <div className="h-full w-full bg-gradient-to-r from-[var(--primary)]/50 via-[var(--secondary)]/40 to-[var(--accent)]/50" />
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center text-center rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 backdrop-blur-md h-full hover:border-[var(--border-strong)] transition-colors duration-300">
        <div className="relative mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 text-[var(--primary)] shadow-[0_0_24px_rgba(0,212,255,0.12)]">
          {Icon && <Icon className="h-6 w-6" strokeWidth={1.85} />}
          <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-[#00D4FF] to-[#4263FF] text-[10px] font-bold text-[#070B16] shadow">
            {number}
          </span>
        </div>

        <h3 className="text-base font-bold text-[var(--text-primary)]">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
    </motion.div>
  );
}
