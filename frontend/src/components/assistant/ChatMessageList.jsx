import { Bot, Loader2, ShieldCheck, User } from 'lucide-react';

export default function ChatMessageList({
  messages = [],
  suggestedQuestions = [],
  isEmailVerified = false,
  loading = false,
  onSelectSuggestion,
}) {
  return (
    <div
      aria-live="polite"
      aria-label="Assistant conversation messages"
      className="flex-1 space-y-4 overflow-y-auto pr-1"
    >
      {messages.length === 0 && (
        <div className="py-8 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--primary)]/30 bg-[var(--primary)]/12 text-[var(--primary)]">
            <Bot className="h-6 w-6" />
          </div>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Ask a cybersecurity question, use voice input, or upload a screenshot to get clear guidance in your selected language.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={!isEmailVerified || loading}
                onClick={() => onSelectSuggestion(q)}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/70 px-3.5 py-2 text-xs text-left text-[var(--text-primary)] hover:border-[var(--primary)]/45 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.map((msg, idx) => (
        <div
          key={idx}
          className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          {msg.role === 'assistant' && (
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--primary)]/35 bg-[var(--primary)]/12 text-[var(--primary)]">
              <Bot className="h-4 w-4" />
            </div>
          )}

          <div
            className={`max-w-[84%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-gradient-to-r from-[#00D4FF]/20 to-[#4263FF]/25 border border-[var(--primary)]/35 text-[var(--text-primary)]'
                : 'border border-[var(--border)] bg-[var(--surface-elevated)]/75 text-[var(--text-primary)]'
            }`}
          >
            {msg.imagePreview && (
              <img
                src={msg.imagePreview}
                alt="Attached screenshot"
                className="mb-2 max-h-40 rounded-lg border border-[var(--border)] object-contain"
              />
            )}
            <p className="whitespace-pre-wrap">{msg.content}</p>

            {msg.safetyReminders?.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-[var(--border)] pt-2 text-xs text-[var(--safe)]">
                {msg.safetyReminders.map((r, rIdx) => (
                  <li key={rIdx} className="flex items-start gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}

            {msg.suggestedFollowUps?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {msg.suggestedFollowUps.map((f, fIdx) => (
                  <button
                    key={fIdx}
                    type="button"
                    disabled={loading}
                    onClick={() => onSelectSuggestion(f)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--primary)] hover:border-[var(--primary)]/40 cursor-pointer"
                  >
                    {f}
                  </button>
                ))}
              </div>
            )}

            {msg.role === 'assistant' && msg.billing ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-[var(--border)]/60 pt-2 text-[11px] text-[var(--text-secondary)]">
                <span>
                  Deducted:{' '}
                  <strong className="text-[var(--primary)]">
                    {msg.billing.creditsCharged} Credit
                    {msg.billing.creditsCharged === 1 ? '' : 's'}
                  </strong>
                </span>
                {msg.billing.tokenUsage?.totalTokens ? (
                  <span>Tokens: {msg.billing.tokenUsage.totalTokens}</span>
                ) : null}
              </div>
            ) : null}
          </div>

          {msg.role === 'user' && (
            <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)]">
              <User className="h-4 w-4" />
            </div>
          )}
        </div>
      ))}

      {loading && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--primary)]" />
          <span>AI Safety Assistant is analyzing...</span>
        </div>
      )}
    </div>
  );
}
