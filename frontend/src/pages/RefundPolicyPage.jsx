import { RotateCcw } from 'lucide-react';
import LegalPageLayout from '../components/LegalPageLayout';

const REFUND_SECTIONS = [
  {
    id: 'no-refund-rule',
    title: '1. Strictly Non-Refundable Credit Purchases',
    paragraphs: [
      'All credit purchases on AI Scam Shield are final and strictly non-refundable. Once any credits are purchased and credited to your account, no money (INR / Rupees) will be refunded under any circumstances for used or unused credits, except where a refund or reversal is required by applicable law.',
    ],
  },
  {
    id: 'successful-purchases',
    title: '2. Successful Credit Purchases',
    paragraphs: [
      'When your payment is verified and the purchased base and promotional bonus credits are added to your Credit Wallet, the transaction is complete and cannot be cancelled or converted back to cash/rupees.',
    ],
  },
  {
    id: 'duplicate-payments',
    title: '3. Duplicate or Incorrect Technical Debits',
    paragraphs: [
      'If you are accidentally charged more than once for the same order due to a duplicate technical debit, please contact support with your Order ID, Transaction ID, and Bank UTR. Verified duplicate technical payments will be investigated and reconciled.',
    ],
  },
  {
    id: 'failed-payments',
    title: '4. Failed & Expired Payments',
    paragraphs: [
      'Failed or expired payment orders do not credit your wallet and are not billed by AI Scam Shield. If funds were debited by your bank or UPI app on a failed transaction, banks typically auto-reverse the amount within standard banking timelines.',
    ],
  },
  {
    id: 'delayed-fulfillment',
    title: '5. Payment Success with Delayed Credit Fulfillment',
    paragraphs: [
      'If a payment succeeds at the payment gateway but credit fulfillment experiences a temporary delay, our backend records a recoverable fulfillment entry so the verified order can be safely credited without charging you twice. You can also click "Refresh Payment Status" on the Checkout page.',
    ],
  },
  {
    id: 'cancellation-before-payment',
    title: '6. Cancellation Before Payment',
    paragraphs: [
      'You may cancel or leave any checkout order before completing the UPI payment. Unpaid orders expire automatically and incur no charge.',
    ],
  },
  {
    id: 'support-contact',
    title: '7. How to Contact Support',
    paragraphs: [
      'For payment reconciliation or duplicate debit inquiries, submit your Order ID and UTR through our Contact / Support page or email [Operator Support Email — configure before public launch].',
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      icon={RotateCcw}
      badge="Billing & Refunds"
      title="Refund & Cancellation Policy"
      subtitle="Clear non-refundable credit purchase policy, failed/duplicate payment handling, and support reconciliation."
      sections={REFUND_SECTIONS}
    />
  );
}
