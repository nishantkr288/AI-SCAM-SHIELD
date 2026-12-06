import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

import ProtectedRoute from '../components/ProtectedRoute';
import TransactionList from '../components/TransactionList';
import AnalysisResultCard from '../components/AnalysisResultCard';
import LanguageSelector from '../components/LanguageSelector';
import PrivacyPage from '../pages/PrivacyPage';
import TermsPage from '../pages/TermsPage';
import RefundPolicyPage from '../pages/RefundPolicyPage';
import AboutPage from '../pages/AboutPage';
import VerifyEmailPage from '../pages/VerifyEmailPage';
import PricingPage from '../pages/PricingPage';
import DashboardPage from '../pages/DashboardPage';
import AssistantPage from '../pages/AssistantPage';
import { LanguageProvider } from '../context/LanguageContext';
import { AuthContext } from '../context/AuthContext';
import {
  calculateGstBreakdown,
  MIN_PURCHASE_CREDITS,
} from '../config/pricing';
import * as api from '../services/api';
import { scannerService } from '../services/scannerService';

function renderWithProviders(
  ui,
  { authValue = {}, initialEntries = ['/'] } = {}
) {
  const defaultAuth = {
    user: null,
    profile: null,
    wallet: { balance: 10, totalPurchased: 0, totalBonus: 0, totalUsed: 0 },
    trialClaimed: true,
    loading: false,
    walletLoading: false,
    isConfigured: true,
    isAuthenticated: false,
    isEmailVerified: false,
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    resetPassword: vi.fn(),
    changePassword: vi.fn(),
    updateAccountProfile: vi.fn(),
    resendVerification: vi.fn().mockResolvedValue(undefined),
    refreshUserAndWallet: vi.fn().mockResolvedValue({ emailVerified: false }),
    syncWallet: vi.fn().mockResolvedValue(null),
    ...authValue,
  };

  return render(
    <AuthContext.Provider value={defaultAuth}>
      <LanguageProvider>
        <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
      </LanguageProvider>
    </AuthContext.Provider>
  );
}

describe('Frontend Unit & Mocked Integration Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders Privacy, Terms, Refund Policy, and About Us pages cleanly without fake claims', () => {
    renderWithProviders(<PrivacyPage />);
    expect(screen.getByRole('heading', { name: /Password Security \(#Hash Protection\)/i })).toBeInTheDocument();

    renderWithProviders(<TermsPage />);
    expect(screen.getByRole('heading', { name: /13\. No-Refund Policy with Applicable Legal Exceptions/i })).toBeInTheDocument();

    renderWithProviders(<RefundPolicyPage />);
    expect(screen.getByRole('heading', { name: /1\. Strictly Non-Refundable Credit Purchases/i })).toBeInTheDocument();

    renderWithProviders(<AboutPage />);
    expect(screen.getByRole('heading', { name: /What AI Scam Shield Is/i })).toBeInTheDocument();
  });

  it('enforces ProtectedRoute boundaries for logged-out, unverified, and verified states', () => {
    // 1. Logged-out -> /login
    renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Private Dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Gate</div>} />
      </Routes>,
      { authValue: { isAuthenticated: false, isEmailVerified: false }, initialEntries: ['/dashboard'] }
    );
    expect(screen.getByText('Login Gate')).toBeInTheDocument();

    // 2. Authenticated but unverified -> /verify-email
    renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Private Dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/verify-email" element={<div>Verify Gate</div>} />
      </Routes>,
      {
        authValue: {
          isAuthenticated: true,
          isEmailVerified: false,
          user: { email: 'test@example.com', emailVerified: false },
        },
        initialEntries: ['/dashboard'],
      }
    );
    expect(screen.getByText('Verify Gate')).toBeInTheDocument();

    // 3. Verified -> renders protected content
    renderWithProviders(
      <Routes>
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Private Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      {
        authValue: {
          isAuthenticated: true,
          isEmailVerified: true,
          user: { email: 'test@example.com', emailVerified: true },
        },
        initialEntries: ['/dashboard'],
      }
    );
    expect(screen.getByText('Private Dashboard')).toBeInTheDocument();
  });

  it('renders full-screen VerifyEmailPage with registered email and 10-credit trial info', () => {
    renderWithProviders(<VerifyEmailPage />, {
      authValue: {
        isAuthenticated: true,
        isEmailVerified: false,
        user: { email: 'alice@example.com', emailVerified: false },
      },
      initialEntries: ['/verify-email'],
    });
    expect(screen.getByText(/Verify Your Email Address/i)).toBeInTheDocument();
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
    expect(screen.getByText(/10 free trial credits/i)).toBeInTheDocument();
  });

  it('supports English, Hindi, and Hinglish language selection when authenticated', async () => {
    const updateSpy = vi.spyOn(api, 'updateUserProfile').mockResolvedValue({ success: true, data: {} });
    renderWithProviders(<LanguageSelector />, {
      authValue: {
        isAuthenticated: true,
        isEmailVerified: true,
        user: { uid: 'u1', emailVerified: true },
      },
    });

    const hinglishBtn = screen.getByRole('button', { name: /Hinglish/i });
    fireEvent.click(hinglishBtn);
    await waitFor(() => {
      expect(hinglishBtn).toHaveAttribute('aria-pressed', 'true');
      expect(updateSpy).toHaveBeenCalledWith({ preferredLanguage: 'hinglish' });
    });

    const hindiBtn = screen.getByRole('button', { name: /Hindi/i });
    fireEvent.click(hindiBtn);
    await waitFor(() => {
      expect(hindiBtn).toHaveAttribute('aria-pressed', 'true');
      expect(updateSpy).toHaveBeenCalledWith({ preferredLanguage: 'hi' });
    });
  });

  it('calculates ₹10+ custom credit quotes and renders PricingPage with custom purchase first', async () => {
    expect(MIN_PURCHASE_CREDITS).toBe(10);
    const quote = calculateGstBreakdown(10);
    expect(quote.baseAmountINR).toBe(10);
    expect(quote.gstAmountINR).toBe(1.8);
    expect(quote.totalPayableINR).toBe(11.8);

    vi.spyOn(api, 'getPublicPricing').mockResolvedValue({
      success: true,
      data: {
        gstRate: 0.18,
        minPurchaseCredits: 10,
        maxPurchaseCredits: 100000,
        bulkOfferTiers: [],
        packs: [
          { id: 'starter', name: 'Starter', baseCredits: 100, totalCredits: 100, baseAmountINR: 100 },
          { id: 'popular', name: 'Popular', baseCredits: 250, totalCredits: 255, baseAmountINR: 250 },
          { id: 'pro', name: 'Pro', baseCredits: 500, totalCredits: 525, baseAmountINR: 500 },
        ],
        tools: [],
      },
    });

    renderWithProviders(<PricingPage />);
    expect(await screen.findByText(/Custom Credit Purchase/i)).toBeInTheDocument();
    expect(screen.getByText(/Predefined Credit Packs/i)).toBeInTheDocument();
    expect(screen.getByText('Starter')).toBeInTheDocument();
  });

  it('renders TransactionList visual badges and AnalysisResultCard Download Report button', () => {
    renderWithProviders(
      <TransactionList
        transactions={[
          {
            transactionId: 'tx_1',
            type: 'FREE_TRIAL',
            credits: 10,
            balanceBefore: 0,
            balanceAfter: 10,
            status: 'SUCCESS',
            description: 'Free trial',
            createdAt: '2026-12-01T10:00:00.000Z',
          },
          {
            transactionId: 'tx_2',
            type: 'SCAN_USAGE',
            credits: -1,
            balanceBefore: 10,
            balanceAfter: 9,
            status: 'SUCCESS',
            scanId: 'scan_abc',
            description: 'URL scan',
            createdAt: '2026-12-02T10:00:00.000Z',
          },
        ]}
      />
    );
    expect(screen.getByText('+10 Credits')).toBeInTheDocument();
    expect(screen.getByText('-1 Credits')).toBeInTheDocument();

    renderWithProviders(
      <AnalysisResultCard
        result={{
          scanId: 'scan_abc',
          riskScore: 85,
          riskLevel: 'HIGH',
          detectedScamType: 'Phishing',
          summary: 'Suspicious domain detected.',
          indicators: ['Lookalike domain'],
          recommendations: ['Do not click'],
          analysisStatus: 'COMPLETE',
        }}
      />
    );
    expect(screen.getByRole('button', { name: /Download Report/i })).toBeInTheDocument();
  });

  it('maps all 8 Dashboard Quick Scan Tools buttons to distinct routes', async () => {
    vi.spyOn(api, 'getDashboardData').mockResolvedValue({
      success: true,
      data: {
        wallet: { balance: 10, totalPurchased: 0, totalUsed: 0 },
        scanHistory: [],
        transactions: [],
        riskOverview: { total: 0, LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0, UNKNOWN: 0 },
      },
    });

    renderWithProviders(<DashboardPage />, {
      authValue: {
        isAuthenticated: true,
        isEmailVerified: true,
        user: { uid: 'u1', displayName: 'Alice', email: 'alice@example.com', emailVerified: true },
      },
    });

    const expectedRoutes = [
      '/scan/message',
      '/scan/email',
      '/scan/url',
      '/scan/screenshot',
      '/assistant',
      '/history',
      '/wallet',
      '/pricing',
    ];
    for (const route of expectedRoutes) {
      const links = await screen.findAllByRole('link');
      expect(links.some((a) => a.getAttribute('href') === route)).toBe(true);
    }
  });

  it('handles AssistantPage voice unsupported notice, image validation, and mocked retry flow', async () => {
    vi.spyOn(api, 'listAssistantConversations').mockResolvedValue({ success: true, data: [] });
    const askSpy = vi
      .spyOn(scannerService, 'askAssistant')
      .mockRejectedValueOnce(new Error('Temporary AI failure'));

    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;

    renderWithProviders(<AssistantPage />, {
      authValue: {
        isAuthenticated: true,
        isEmailVerified: true,
        user: { uid: 'u1', emailVerified: true },
      },
    });

    // Voice unsupported
    fireEvent.click(screen.getByRole('button', { name: /Start voice input/i }));
    expect(screen.getByText(/Voice input is not supported in this browser/i)).toBeInTheDocument();

    // Invalid image MIME
    const fileInput = screen.getByLabelText(/Upload image attachment/i);
    const badFile = new File(['hello'], 'bad.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Unsupported image format/i);

    // Send & trigger Retry state
    const textInput = screen.getByLabelText(/Ask a digital safety question/i);
    fireEvent.change(textInput, { target: { value: 'Is this link safe?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    expect(await screen.findByRole('button', { name: /Retry/i })).toBeInTheDocument();
    expect(askSpy).toHaveBeenCalledTimes(1);
  });
});
