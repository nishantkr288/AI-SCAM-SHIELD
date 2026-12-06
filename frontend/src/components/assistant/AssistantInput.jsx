import { Mic, MicOff, Paperclip, Send, X } from 'lucide-react';
import PrimaryButton from '../PrimaryButton';

export default function AssistantInput({
  fileInputRef,
  imageFile,
  imagePreview,
  input,
  listening,
  loading,
  isEmailVerified,
  onSelectImage,
  onRemoveImage,
  onToggleVoice,
  onChangeInput,
  onSubmit,
}) {
  return (
    <>
      {imagePreview && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-2.5">
          <img
            src={imagePreview}
            alt="Preview attachment"
            className="h-14 w-14 rounded-lg object-cover border border-[var(--border)]"
          />
          <div className="flex-1 min-w-0">
            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
              {imageFile?.name}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {imageFile ? `${(imageFile.size / 1024).toFixed(0)} KB` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onRemoveImage}
            aria-label="Remove attached image"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-[var(--critical)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="mt-4 pt-4 border-t border-[var(--border)] flex flex-wrap sm:flex-nowrap items-center gap-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
          onChange={(e) => onSelectImage(e.target.files?.[0])}
          className="hidden"
          aria-label="Upload image attachment"
        />

        <button
          type="button"
          disabled={loading || !isEmailVerified}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Attach screenshot image"
          title="Attach image (PNG, JPG, WEBP up to 5 MB)"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={loading || !isEmailVerified}
          onClick={onToggleVoice}
          aria-label={listening ? 'Stop voice recording' : 'Start voice input'}
          title={listening ? 'Stop recording' : 'Voice input'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer disabled:opacity-50 ${
            listening
              ? 'border-[var(--critical)] bg-[var(--critical)]/15 text-[var(--critical)] animate-pulse'
              : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40'
          }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => onChangeInput(e.target.value)}
          aria-label="Ask a digital safety question"
          placeholder={
            listening
              ? 'Listening... speak your question'
              : isEmailVerified
              ? 'Ask a digital safety question or describe a suspicious message...'
              : 'Verify your email to use the AI Safety Assistant'
          }
          disabled={loading || !isEmailVerified}
          className="flex-1 min-w-[180px] rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:outline-none disabled:opacity-60"
        />

        <PrimaryButton
          type="submit"
          disabled={loading || !isEmailVerified || (!input.trim() && !imageFile)}
        >
          <Send className="h-4 w-4" />
          <span>Send</span>
        </PrimaryButton>
      </form>
    </>
  );
}
