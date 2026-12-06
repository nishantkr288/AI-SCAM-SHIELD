import PDFDocument from 'pdfkit';

/**
 * Generates a branded, privacy-safe PDF scan report buffer.
 * Never includes API keys, raw uploaded screenshots, or internal system info.
 */
export const generateScanReportPdf = (report) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 48,
      size: 'A4',
      info: {
        Title: `AI Scam Shield Report - ${report.scanId}`,
        Author: 'AI Scam Shield',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Branding
    doc
      .fontSize(20)
      .fillColor('#0F172A')
      .text('AI SCAM SHIELD', { continued: true })
      .fillColor('#0284C7')
      .text('  |  Digital Scam Analysis Report');

    doc
      .fontSize(9)
      .fillColor('#475569')
      .text('Detect. Explain. Prevent Digital Scams.')
      .moveDown(0.8);

    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor('#CBD5E1')
      .lineWidth(1)
      .stroke()
      .moveDown(1);

    // Report Metadata
    doc.fontSize(10).fillColor('#0F172A');
    doc.text(`Report ID: ${report.scanId}`);
    doc.text(`Scan Type: ${String(report.scanType || 'unknown').toUpperCase()}`);
    doc.text(
      `Date: ${report.createdAt ? new Date(report.createdAt).toUTCString() : 'N/A'}`
    );
    doc.text(`Analysis Status: ${report.analysisStatus || 'UNKNOWN'}`);
    doc.text(`Credits Charged: ${report.creditsCharged ?? 0}`);
    doc.moveDown(0.8);

    // Risk Assessment Box
    const scoreText =
      typeof report.riskScore === 'number'
        ? `${report.riskScore} / 100`
        : 'Inconclusive';
    doc
      .fontSize(13)
      .fillColor('#0F172A')
      .text(
        `Risk Level: ${report.riskLevel || 'UNKNOWN'}   |   Risk Score: ${scoreText}`
      );
    if (report.detectedScamType) {
      doc
        .fontSize(10)
        .fillColor('#334155')
        .text(`Detected Category: ${report.detectedScamType}`);
    }
    doc.moveDown(0.8);

    // Summary & Explanation
    if (report.summary) {
      doc.fontSize(12).fillColor('#0284C7').text('Summary');
      doc.fontSize(10).fillColor('#1E293B').text(report.summary).moveDown(0.6);
    }

    if (report.explanation) {
      doc.fontSize(12).fillColor('#0284C7').text('Analysis Explanation');
      doc.fontSize(10).fillColor('#1E293B').text(report.explanation).moveDown(0.6);
    }

    // Indicators
    doc.fontSize(12).fillColor('#0284C7').text('Observed Indicators');
    if (Array.isArray(report.indicators) && report.indicators.length > 0) {
      for (const ind of report.indicators) {
        doc
          .fontSize(10)
          .fillColor('#0F172A')
          .text(`• ${ind.description || 'Indicator'}`);
        if (ind.evidence) {
          doc
            .fontSize(9)
            .fillColor('#475569')
            .text(`  Evidence: "${ind.evidence}"`);
        }
        if (ind.reason) {
          doc.fontSize(9).fillColor('#334155').text(`  Reason: ${ind.reason}`);
        }
        doc.moveDown(0.25);
      }
    } else {
      doc
        .fontSize(10)
        .fillColor('#475569')
        .text('No specific scam indicators were recorded.');
    }
    doc.moveDown(0.6);

    // Recommendations
    if (Array.isArray(report.recommendedActions) && report.recommendedActions.length > 0) {
      doc.fontSize(12).fillColor('#16A34A').text('Recommended Safety Actions');
      for (const action of report.recommendedActions) {
        doc.fontSize(10).fillColor('#1E293B').text(`• ${action}`);
      }
      doc.moveDown(0.8);
    }

    // Limitations & Disclaimer
    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor('#CBD5E1')
      .lineWidth(0.75)
      .stroke()
      .moveDown(0.6);

    if (report.evidenceLimitations) {
      doc
        .fontSize(8.5)
        .fillColor('#475569')
        .text(`Limitations: ${report.evidenceLimitations}`)
        .moveDown(0.3);
    }

    doc
      .fontSize(8.5)
      .fillColor('#64748B')
      .text(
        'Disclaimer: Automated AI and rule-based scam analysis can make mistakes and does not guarantee safety or prove fraud. Always verify sensitive financial or account requests directly through official channels.'
      );

    doc.end();
  });

/**
 * Generates a branded Payment Receipt PDF for verified PAID orders only.
 * Clearly labeled as a Payment Receipt (no invented GSTIN or company address).
 */
export const generatePaymentInvoicePdf = ({ order, customer }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      margin: 48,
      size: 'A4',
      info: {
        Title: `AI Scam Shield Payment Receipt - ${order.orderId}`,
        Author: 'AI Scam Shield',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const invoiceNumber = `REC-${String(order.orderId).slice(-8).toUpperCase()}`;

    doc
      .fontSize(20)
      .fillColor('#0F172A')
      .text('AI SCAM SHIELD', { continued: true })
      .fillColor('#0284C7')
      .text('  |  PAYMENT RECEIPT');

    doc
      .fontSize(9)
      .fillColor('#475569')
      .text('One-Time Credit Purchase Receipt (Non-Tax-Invoice Informational Receipt)')
      .moveDown(0.8);

    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor('#CBD5E1')
      .lineWidth(1)
      .stroke()
      .moveDown(1);

    doc.fontSize(10).fillColor('#0F172A');
    doc.text(`Receipt Number: ${invoiceNumber}`);
    doc.text(`Order ID: ${order.orderId}`);
    doc.text(`Transaction / Payment ID: ${order.providerPaymentId || order.utr || 'Verified'}`);
    if (order.utr) doc.text(`Bank UTR: ${order.utr}`);
    doc.text(
      `Payment Date: ${order.paidAt ? new Date(order.paidAt).toUTCString() : new Date(order.updatedAt).toUTCString()}`
    );
    doc.text(`Payment Gateway: ${String(order.provider || 'FamPay').toUpperCase()}`);
    doc.text(`Payment Status: ${order.status}`);
    doc.moveDown(0.8);

    doc.fontSize(11).fillColor('#0284C7').text('Customer Details');
    doc.fontSize(10).fillColor('#1E293B');
    doc.text(`Name: ${customer?.displayName || 'Verified User'}`);
    doc.text(`Email: ${customer?.email || 'N/A'}`);
    doc.moveDown(0.8);

    doc.fontSize(11).fillColor('#0284C7').text('Credit & Billing Breakdown');
    doc.fontSize(10).fillColor('#1E293B');
    doc.text(`Package: ${order.packName || 'Custom Credits'}`);
    doc.text(`Base Credits Purchased: ${order.baseCredits}`);
    if (order.bonusCredits > 0) {
      doc.text(`Promotional Bonus Credits: +${order.bonusCredits}`);
    }
    doc.text(`Total Credits Delivered: ${order.totalCredits}`);
    doc.moveDown(0.4);
    doc.text(`Base Amount: INR ${Number(order.baseAmount || 0).toFixed(2)}`);
    if (order.bulkDiscount > 0) {
      doc.text(`Bulk Discount (${order.bulkDiscountPercent || 0}%): -INR ${Number(order.bulkDiscount).toFixed(2)}`);
    }
    if (order.couponCode) {
      doc.text(`Coupon (${order.couponCode}): -INR ${Number(order.couponDiscount || 0).toFixed(2)}`);
    }
    doc.text(`Taxable Amount: INR ${Number(order.taxableAmount || 0).toFixed(2)}`);
    doc.text(
      `GST (${Math.round(Number(order.gstRate || 0.18) * 100)}%): INR ${Number(order.gstAmount || 0).toFixed(2)}`
    );
    doc
      .fontSize(12)
      .fillColor('#0F172A')
      .text(`Total Amount Paid: INR ${Number(order.totalPayable || 0).toFixed(2)}`)
      .moveDown(1);

    doc
      .moveTo(48, doc.y)
      .lineTo(547, doc.y)
      .strokeColor('#CBD5E1')
      .lineWidth(0.75)
      .stroke()
      .moveDown(0.6);

    doc
      .fontSize(8.5)
      .fillColor('#64748B')
      .text(
        'Refund Policy: Credit purchases are final and non-refundable once successfully credited to an account, except where a refund or reversal is required by applicable law or where a duplicate, incorrect or failed payment needs correction.'
      )
      .moveDown(0.4);

    doc
      .fontSize(8.5)
      .fillColor('#64748B')
      .text(
        'Note: This document is a payment receipt generated from your verified order record. Formal GST tax invoicing requires configured business tax registration details.'
      );

    doc.end();
  });
