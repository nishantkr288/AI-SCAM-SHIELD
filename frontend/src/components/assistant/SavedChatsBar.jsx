import { History } from 'lucide-react';

export default function SavedChatsBar({
  savedConversations = [],
  activeConversationId = '',
  disabled = false,
  onSelectConversation,
}) {
  if (!savedConversations.length) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
        <History className="h-3.5 w-3.5 text-[var(--primary)]" />
        Saved Chats:
      </span>
      {savedConversations.map((conv) => {
        const active = conv.conversationId === activeConversationId;
        return (
          <button
            key={conv.conversationId}
            type="button"
            disabled={disabled}
            onClick={() => onSelectConversation(conv.conversationId)}
            className={`shrink-0 max-w-[220px] truncate rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              active
                ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title={conv.title}
          >
            {conv.title}
          </button>
        );
      })}
    </div>
  );
}
