/**
 * Analytics Routes for NEPA Platform
 * REST API endpoints for analytics dashboard
 */

const express = require('express');
const router = express.Router();
const AnalyticsService = require('./analytics-service');

/**
 * Get payment trends for date range
 * Query params:
 * - startDate: ISO date string
 * - endDate: ISO date string
 */
router.get('/payment-trends', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ 
        error: 'startDate and endDate query parameters are required' 
      });
    }

    const trends = await AnalyticsService.getPaymentTrends(
      new Date(startDate),
      new Date(endDate)
    );
    
    res.json({
      success: true,
      data: trends,
      period: { startDate, endDate }
    });
  } catch (error) {
    console.error('Error in payment trends:', error);
    res.status(500).json({ 
      error: 'Failed to fetch payment trends',
      details: error.message 
    });
  }
});

/**
 * Get user metrics for date range
 * Query params:
 * - startDate: ISO date string
 * - endDate: ISO date string
 */
router.get('/user-metrics', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ 
        error: 'startDate and endDate query parameters are required' 
      });
    }

    const metrics = await AnalyticsService.getUserMetrics(
      new Date(startDate),
      new Date(endDate)
    );
    
    res.json({
      success: true,
      data: metrics,
      period: { startDate, endDate }
    });
  } catch (error) {
    console.error('Error in user metrics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user metrics',
      details: error.message 
    });
  }
});

/**
 * Get real-time metrics
 * No query params required
 */
router.get('/real-time', async (req, res) => {
  try {
    const metrics = await AnalyticsService.getRealTimeMetrics();
    
    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in real-time metrics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch real-time metrics',
      details: error.message 
    });
  }
});

/**
 * Get predictive analytics
 * No query params required
 */
router.get('/predictive', async (req, res) => {
  try {
    const analytics = await AnalyticsService.getPredictiveAnalytics();
    
    res.json({
      success: true,
      data: analytics,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in predictive analytics:', error);
    res.status(500).json({ 
      error: 'Failed to generate predictive analytics',
      details: error.message 
    });
  }
});

/**
 * Export analytics data
 * Path params:
 * - type: 'excel' or 'pdf'
 * Query params:
 * - startDate: ISO date string
 * - endDate: ISO date string
 */
router.get('/export/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ 
        error: 'startDate and endDate query parameters are required' 
      });
    }

    if (!['excel', 'pdf'].includes(type)) {
      return res.status(400).json({ 
        error: 'Export type must be either "excel" or "pdf"' 
      });
    }

    const exportData = await AnalyticsService.exportData(
      type,
      new Date(startDate),
      new Date(endDate)
    );

    if (type === 'excel') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="nepa-analytics-${startDate}-to-${endDate}.xlsx"`);
      res.send(exportData);
    } else if (type === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="nepa-analytics-${startDate}-to-${endDate}.pdf"`);
      res.send(exportData);
    }
  } catch (error) {
    console.error('Error in export:', error);
    res.status(500).json({ 
      error: 'Failed to export data',
      details: error.message 
    });
  }
});

/**
 * Process Stellar transaction webhook
 * POST endpoint for real-time transaction processing
 */
router.post('/stellar-webhook', async (req, res) => {
  try {
    const transaction = req.body;
    
    if (!transaction.hash) {
      return res.status(400).json({ 
        error: 'Transaction hash is required' 
      });
    }

    const processedPayment = await AnalyticsService.processStellarTransaction(transaction);
    
    res.json({
      success: true,
      data: processedPayment,
      message: 'Transaction processed successfully'
    });
  } catch (error) {
    console.error('Error processing Stellar transaction:', error);
    res.status(500).json({ 
      error: 'Failed to process transaction',
      details: error.message 
    });
  }
});

/**
 * Get dashboard summary
 * Combines multiple analytics endpoints for dashboard overview
 */
router.get('/dashboard-summary', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    // Default to last 30 days if no dates provided
    const defaultEndDate = new Date();
    const defaultStartDate = new Date(defaultEndDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    const start = startDate ? new Date(startDate) : defaultStartDate;
    const end = endDate ? new Date(endDate) : defaultEndDate;

    const [paymentTrends, userMetrics, realTimeMetrics, predictiveAnalytics] = await Promise.all([
      AnalyticsService.getPaymentTrends(start, end),
      AnalyticsService.getUserMetrics(start, end),
      AnalyticsService.getRealTimeMetrics(),
      AnalyticsService.getPredictiveAnalytics()
    ]);

    res.json({
      success: true,
      data: {
        paymentTrends,
        userMetrics,
        realTimeMetrics,
        predictiveAnalytics
      },
      period: {
        startDate: start.toISOString(),
        endDate: end.toISOString()
      },
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in dashboard summary:', error);
    res.status(500).json({ 
      error: 'Failed to generate dashboard summary',
      details: error.message 
    });
  }
});

/**
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    service: 'NEPA Analytics API',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
