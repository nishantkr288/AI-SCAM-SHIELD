import {
  getScanHistoryPage,
  getScanReportById,
  WalletError,
} from '../services/walletService.js';
import { generateScanReportPdf } from '../services/pdfReportService.js';

export const createScansControllers = (deps = {}) => {
  const fetchHistory = deps.getScanHistoryPage || getScanHistoryPage;
  const fetchReport = deps.getScanReportById || getScanReportById;
  const makePdf = deps.generateScanReportPdf || generateScanReportPdf;

  const listHistory = async (req, res, next) => {
    try {
      const { scanType = '', riskLevel = '', page = '1', limit = '10' } = req.query;
      const data = await fetchHistory(
        {
          uid: req.user.uid,
          scanType: String(scanType || '').trim(),
          riskLevel: String(riskLevel || '').trim().toUpperCase(),
          page: Number(page) || 1,
          limit: Number(limit) || 10,
        },
        deps.walletDeps
      );

      return res.status(200).json({
        success: true,
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  const getReport = async (req, res, next) => {
    try {
      const report = await fetchReport(
        { uid: req.user.uid, scanId: req.params.scanId },
        deps.walletDeps
      );

      return res.status(200).json({
        success: true,
        data: report,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  const downloadPdf = async (req, res, next) => {
    try {
      const report = await fetchReport(
        { uid: req.user.uid, scanId: req.params.scanId },
        deps.walletDeps
      );

      const pdfBuffer = await makePdf(report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="AI-Scam-Shield-Report-${report.scanId}.pdf"`
      );
      return res.status(200).send(pdfBuffer);
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  return { listHistory, getReport, downloadPdf };
};
