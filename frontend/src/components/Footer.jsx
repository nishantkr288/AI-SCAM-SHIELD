import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useTranslation } from '../hooks/useTranslation';

export default function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  const columns = [
    {
      title: t.footer.product,
      links: [
        { label: t.footer.links.home, to: '/' },
        { label: t.footer.links.features, to: '/features' },
        { label: t.footer.links.howItWorks, to: '/how-it-works' },
        { label: t.nav?.pricing || 'Pricing', to: '/pricing' },
      ],
    },
    {
      title: t.footer.resources,
      links: [
        { label: t.footer.links.scamAwareness, to: '/safety-center#awareness' },
        { label: t.footer.links.safetyCenter, to: '/safety-center' },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { label: t.footer.links.about, to: '/about' },
        { label: t.footer.links.contact, to: '/contact' },
      ],
    },
    {
      title: t.footer.legal,
      links: [
        { label: t.footer.links.privacy, to: '/privacy' },
        { label: t.footer.links.terms, to: '/terms' },
        { label: 'Refund Policy', to: '/refund-policy' },
      ],
    },
  ];

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--background-secondary)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-flex items-center">
              <Logo size="md" layout="full" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">
              {t.brand.description}
            </p>
            <p className="mt-3 text-xs font-medium text-[var(--primary)]">
              {t.brand.tagline}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            {columns.map((col) => (
              <div key={col.title}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                  {col.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.to + link.label}>
                      <Link
                        to={link.to}
                        className="text-sm text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[var(--border)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--text-secondary)]">
            &copy; {year} {t.footer.copyright}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            {t.hero.trustMicrocopy}
          </p>
        </div>
      </div>
    </footer>
  );
}
