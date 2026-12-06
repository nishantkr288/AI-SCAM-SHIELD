import { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import AnalysisResultCard from '../components/AnalysisResultCard';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { scannerService } from '../services/scannerService';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export default function ScreenshotScannerPage() {
  const { user, wallet, isEmailVerified, syncWallet } = useAuth();
  const { language } = useTranslation();
  const inputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const selectFile = (candidate) => {
    setError('');
    setResult(null);
    setUploadProgress(0);

    if (!candidate) return;
    if (!ALLOWED_TYPES.includes(candidate.type)) {
      setError('Unsupported file format. Please upload a PNG, JPG, JPEG, or WEBP image.');
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError('Screenshot size must not exceed 5 MB.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(candidate);
    setPreviewUrl(URL.createObjectURL(candidate));
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setUploadProgress(0);
    setResult(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a screenshot image first.');
      return;
    }

    setError('');
    setResult(null);
    setLoading(true);
    setUploadProgress(0);

    try {
      const data = await scannerService.scanScreenshot(
        file,
        (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        },
        language
      );
      setResult(data);
      if (user) syncWallet(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Screenshot Scam Detection
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Upload screenshots of suspicious messages, fake payment confirmations, QR requests, or prize notices for multimodal AI inspection.
            </p>
          </div>

          <GlassCard className="p-6 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-2.5 text-xs">
              <span className="text-[var(--text-secondary)]">
                Estimated cost: <strong className="text-[var(--primary)]">~2 Credits</strong> • Balance:{' '}
                <strong className="text-[var(--text-primary)]">{wallet?.balance ?? 0} Credits</strong>
              </span>
              {!isEmailVerified && (
                <span className="font-semibold text-[var(--medium)]">
                  Verify your email to run screenshot scans.
                </span>
              )}
            </div>

            <form onSubmit={handleAnalyze} className="space-y-5">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  selectFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-[var(--primary)] bg-[var(--primary)]/10'
                    : 'border-[var(--border)] bg-[var(--input-bg)]'
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={(e) => selectFile(e.target.files?.[0])}
                  className="hidden"
                  id="screenshot-upload-input"
                />

                {!previewUrl ? (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/12 text-[var(--primary)]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Drag and drop a screenshot here, or browse
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      PNG, JPG, JPEG, WEBP up to 5 MB • Screenshots are processed in memory and not stored permanently
                    </p>
                    <SecondaryButton
                      type="button"
                      size="sm"
                      onClick={() => inputRef.current?.click()}
                    >
                      Browse Image
                    </SecondaryButton>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <img
                      src={previewUrl}
                      alt="Uploaded screenshot preview"
                      className="mx-auto max-h-72 rounded-xl border border-[var(--border)] object-contain"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <SecondaryButton
                        type="button"
                        size="sm"
                        onClick={() => inputRef.current?.click()}
                      >
                        Replace Image
                      </SecondaryButton>
                      <SecondaryButton type="button" size="sm" onClick={clearFile}>
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </SecondaryButton>
                    </div>
                  </div>
                )}
              </div>

              {loading && uploadProgress > 0 && uploadProgress < 100 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                    <span>Uploading screenshot...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-elevated)] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#00D4FF] to-[#4263FF] transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <PrimaryButton
                  type="submit"
                  disabled={!file || loading || !isEmailVerified}
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Analyzing Screenshot...' : 'Analyze Screenshot'}</span>
                </PrimaryButton>
              </div>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-4 py-3 text-sm text-[var(--critical)]"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {result?.extractedText && (
              <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] p-4 text-xs">
                <p className="font-semibold uppercase tracking-wider text-[var(--primary)] mb-1">
                  Extracted Text Observed in Screenshot
                </p>
                <p className="text-[var(--text-secondary)] whitespace-pre-wrap">
                  {result.extractedText}
                </p>
              </div>
            )}

            <AnalysisResultCard result={result} />
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
