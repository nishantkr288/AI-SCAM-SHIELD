import { useState } from 'react';
import { CheckCircle, Info, Mail } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import { useTranslation } from '../hooks/useTranslation';

export default function ContactPage() {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (submitted) setSubmitted(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <>
      <PageHeader
        icon={Mail}
        badge={t.pages.contact.badge}
        title={t.pages.contact.title}
        subtitle={t.pages.contact.subtitle}
      />

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <GlassCard className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                  >
                    {t.pages.contact.nameLabel}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange('name')}
                    placeholder={t.pages.contact.namePlaceholder}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                  >
                    {t.pages.contact.emailLabel}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange('email')}
                    placeholder={t.pages.contact.emailPlaceholder}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                >
                  {t.pages.contact.subjectLabel}
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  required
                  value={form.subject}
                  onChange={handleChange('subject')}
                  placeholder={t.pages.contact.subjectPlaceholder}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                >
                  {t.pages.contact.messageLabel}
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={handleChange('message')}
                  placeholder={t.pages.contact.messagePlaceholder}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none resize-y"
                />
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-3 text-xs text-[var(--text-secondary)]">
                <Info className="h-4 w-4 shrink-0 text-[var(--primary)] mt-0.5" />
                <span>{t.pages.contact.notice}</span>
              </div>

              <PrimaryButton type="submit" className="w-full sm:w-auto">
                <span>{t.pages.contact.submit}</span>
              </PrimaryButton>
            </form>

            {submitted && (
              <div
                role="status"
                className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--safe)]/35 bg-[var(--safe)]/10 px-4 py-3.5 text-sm"
              >
                <CheckCircle className="h-5 w-5 shrink-0 text-[var(--safe)] mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--text-primary)]">
                    {t.pages.contact.submittedTitle}
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    {t.pages.contact.submittedBody}
                  </p>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </section>
    </>
  );
}
