import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Plus, RefreshCw } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import SecondaryButton from '../components/SecondaryButton';
import SavedChatsBar from '../components/assistant/SavedChatsBar';
import ChatMessageList from '../components/assistant/ChatMessageList';
import AssistantInput from '../components/assistant/AssistantInput';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import {
  getAssistantConversation,
  listAssistantConversations,
} from '../services/api';
import { scannerService } from '../services/scannerService';

const SUGGESTED_QUESTIONS = [
  'Someone asked for my UPI PIN to receive a refund. Is that a scam?',
  'I accidentally clicked a suspicious link. What should I do right now?',
  'How can I spot a fake job offer or lottery message?',
  'What steps should I take if I already shared an OTP?',
];

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AssistantPage() {
  const { user, wallet, isEmailVerified, syncWallet } = useAuth();
  const { language } = useTranslation();

  const [conversationId, setConversationId] = useState('');
  const [savedConversations, setSavedConversations] = useState([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedPayload, setLastFailedPayload] = useState(null);

  const fileInputRef = useRef(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const recognitionRef = useRef(null);
  const listeningDesiredRef = useRef(false);
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');

  const loadSavedConversations = useCallback(async () => {
    if (!isEmailVerified) return;
    try {
      const res = await listAssistantConversations();
      if (res?.success && Array.isArray(res?.data)) {
        setSavedConversations(res.data);
      }
    } catch {
      // Ignore silent list errors
    }
  }, [isEmailVerified]);

  useEffect(() => {
    loadSavedConversations();
  }, [loadSavedConversations]);

  const handleOpenConversation = async (targetConvId) => {
    if (!targetConvId || loadingConversation) return;
    setLoadingConversation(true);
    setError('');
    try {
      const res = await getAssistantConversation(targetConvId);
      if (res?.success && res?.data) {
        setConversationId(res.data.conversationId);
        setMessages(Array.isArray(res.data.messages) ? res.data.messages : []);
      }
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Unable to load saved conversation.');
    } finally {
      setLoadingConversation(false);
    }
  };

  const handleSelectImage = (file) => {
    setError('');
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Unsupported image format. Only PNG, JPG, JPEG, and WEBP are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image size must not exceed 5 MB.');
      return;
    }
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const stopVoiceInput = () => {
    listeningDesiredRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore already stopped
      }
    }
    setListening(false);
  };

  const toggleVoiceInput = () => {
    setVoiceNotice('');
    if (listening || listeningDesiredRef.current) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceNotice(
        'Voice input is not supported in this browser. You can type your message normally.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      listeningDesiredRef.current = true;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => {
        if (listeningDesiredRef.current) {
          try {
            recognition.start();
          } catch {
            listeningDesiredRef.current = false;
            setListening(false);
          }
        } else {
          setListening(false);
        }
      };
      recognition.onerror = (evt) => {
        if (evt.error === 'no-speech' && listeningDesiredRef.current) return;
        listeningDesiredRef.current = false;
        setListening(false);
        if (evt.error === 'not-allowed' || evt.error === 'service-not-allowed') {
          setVoiceNotice('Microphone permission was denied. Please allow access to use voice input.');
        } else if (evt.error === 'audio-capture') {
          setVoiceNotice('No microphone was detected on your device.');
        } else {
          setVoiceNotice('Voice recognition stopped. Click the mic to start again.');
        }
      };
      recognition.onresult = (evt) => {
        let finalTranscript = '';
        for (let i = evt.resultIndex; i < evt.results.length; i += 1) {
          if (evt.results[i].isFinal) {
            finalTranscript += `${evt.results[i][0]?.transcript || ''} `;
          }
        }
        const cleaned = finalTranscript.trim();
        if (cleaned) {
          setInput((prev) => (prev ? `${prev.trim()} ${cleaned}` : cleaned));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      listeningDesiredRef.current = false;
      setListening(false);
      setVoiceNotice('Unable to start voice input in this browser.');
    }
  };

  const sendMessage = async (textToSend, attachedFile = imageFile) => {
    const trimmed = String(textToSend || '').trim();
    if ((!trimmed && !attachedFile) || loading) return;

    if (listening || listeningDesiredRef.current) {
      stopVoiceInput();
    }

    const effectiveMessage =
      trimmed || 'Please inspect this uploaded screenshot and explain any scam risks.';

    setError('');
    setLastFailedPayload(null);

    const previewCopy = imagePreview;
    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: effectiveMessage,
        hasImage: Boolean(attachedFile),
        imagePreview: previewCopy || '',
      },
    ]);
    setInput('');
    setImageFile(null);
    setImagePreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setLoading(true);

    try {
      const data = await scannerService.askAssistant({
        message: effectiveMessage,
        conversationId,
        history: messages,
        language,
        imageFile: attachedFile || null,
      });

      if (data.conversationId) {
        setConversationId(data.conversationId);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          safetyReminders: data.safetyReminders || [],
          suggestedFollowUps: data.suggestedFollowUps || [],
          billing: data.billing || null,
        },
      ]);
      loadSavedConversations();
      if (user) syncWallet(user);
    } catch (err) {
      setError(err.message);
      setLastFailedPayload({ message: effectiveMessage, imageFile: attachedFile });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input, imageFile);
  };

  const handleRetry = () => {
    if (!lastFailedPayload || loading) return;
    sendMessage(lastFailedPayload.message, lastFailedPayload.imageFile);
  };

  const handleNewConversation = () => {
    setConversationId('');
    setMessages([]);
    setError('');
    setLastFailedPayload(null);
    setInput('');
    removeImage();
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 flex flex-col space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                AI Safety Assistant
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Ask questions, speak via microphone, or attach a suspicious screenshot. Never share OTPs, PINs, or passwords.
              </p>
            </div>

            <SecondaryButton size="sm" onClick={handleNewConversation}>
              <Plus className="h-4 w-4" />
              <span>New Conversation</span>
            </SecondaryButton>
          </div>

          <SavedChatsBar
            savedConversations={savedConversations}
            activeConversationId={conversationId}
            disabled={loadingConversation || loading}
            onSelectConversation={handleOpenConversation}
          />

          <GlassCard className="flex flex-col p-5 sm:p-6 min-h-[500px]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-2 text-xs">
              <span className="text-[var(--text-secondary)]">
                Est. Cost:{' '}
                <strong className="text-[var(--primary)]">
                  {imageFile ? '~1–2 Credits (with image)' : '~1 Credit'}
                </strong>{' '}
                • Balance:{' '}
                <strong className="text-[var(--text-primary)]">{wallet?.balance ?? 0} Credits</strong>
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                1 Credit ≈ up to ~1,800 tokens (dynamic above limit) • Max 2,500 in / 800 out • Image max 5 MB
              </span>
              {!isEmailVerified && (
                <span className="font-semibold text-[var(--medium)]">
                  Verify your email to chat with the AI Safety Assistant.
                </span>
              )}
            </div>

            <ChatMessageList
              messages={messages}
              suggestedQuestions={SUGGESTED_QUESTIONS}
              isEmailVerified={isEmailVerified}
              loading={loading}
              onSelectSuggestion={(q) => sendMessage(q, null)}
            />

            {voiceNotice && (
              <p role="status" className="mt-3 text-xs text-[var(--medium)]">
                {voiceNotice}
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-3.5 py-2.5 text-xs text-[var(--critical)]"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                {lastFailedPayload && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={loading}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--critical)]/40 px-2.5 py-1 text-[11px] font-semibold hover:bg-[var(--critical)]/15 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            )}

            <AssistantInput
              fileInputRef={fileInputRef}
              imageFile={imageFile}
              imagePreview={imagePreview}
              input={input}
              listening={listening}
              loading={loading}
              isEmailVerified={isEmailVerified}
              onSelectImage={handleSelectImage}
              onRemoveImage={removeImage}
              onToggleVoice={toggleVoiceInput}
              onChangeInput={setInput}
              onSubmit={handleSubmit}
            />
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
