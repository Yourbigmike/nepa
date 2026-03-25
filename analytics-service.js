/**
 * Analytics Service for NEPA Platform
 * Provides comprehensive analytics for utility payments
 */

const mongoose = require('mongoose');

// Payment Schema
const PaymentSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'XLM' },
  utilityType: { type: String, enum: ['electricity', 'water'], required: true, index: true },
  transactionHash: { type: String, required: true, unique: true },
  timestamp: { type: Date, default: Date.now, index: true },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending', index: true },
  walletAddress: { type: String, required: true },
  metadata: {
    customerName: String,
    accountNumber: String,
    location: String,
    paymentMethod: String
  }
}, { timestamps: true });

// User Schema
const UserSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, index: true },
  email: String,
  registrationDate: { type: Date, default: Date.now },
  totalPayments: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  lastPaymentDate: Date,
  isActive: { type: Boolean, default: true },
  preferences: {
    notifications: Boolean,
    autoPayment: Boolean
  }
}, { timestamps: true });

const Payment = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
const User = mongoose.models.User || mongoose.model('User', UserSchema);

class AnalyticsService {
  
  /**
   * Get payment trends for date range
   */
  static async getPaymentTrends(startDate, endDate) {
    const matchStage = {
      timestamp: { $gte: new Date(startDate), $lte: new Date(endDate) },
      status: 'completed'
    };

    const [dailyTrends, utilityBreakdown] = await Promise.all([
      // Daily trends
      Payment.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
            totalAmount: { $sum: "$amount" },
            transactionCount: { $sum: 1 },
            avgAmount: { $avg: "$amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Utility breakdown
      Payment.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: "$utilityType",
            totalAmount: { $sum: "$amount" },
            transactionCount: { $sum: 1 },
            avgAmount: { $avg: "$amount" }
          }
        }
      ])
    ]);

    return { dailyTrends, utilityBreakdown };
  }

  /**
   * Get user metrics for date range
   */
  static async getUserMetrics(startDate, endDate) {
    const [activeUsers, userGrowth, topUsers] = await Promise.all([
      // Active users count
      Payment.distinct('userId', {
        timestamp: { $gte: new Date(startDate), $lte: new Date(endDate) },
        status: 'completed'
      }),

      // User growth
      User.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$registrationDate" } },
            newUsers: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Top users
      Payment.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: "$userId",
            totalAmount: { $sum: "$amount" },
            transactionCount: { $sum: 1 }
          }
        },
        { $sort: { totalAmount: -1 } },
        { $limit: 10 }
      ])
    ]);

    return {
      activeUsersCount: activeUsers.length,
      userGrowth,
      topUsers
    };
  }

  /**
   * Get real-time metrics
   */
  static async getRealTimeMetrics() {
    const now = new Date();
    const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalPayments,
      last24hPayments,
      last7dPayments,
      totalUsers,
      activeUsers24h,
      pendingPayments
    ] = await Promise.all([
      Payment.countDocuments({ status: 'completed' }),
      Payment.countDocuments({ 
        status: 'completed', 
        timestamp: { $gte: last24h } 
      }),
      Payment.countDocuments({ 
        status: 'completed', 
        timestamp: { $gte: last7d } 
      }),
      User.countDocuments(),
      Payment.distinct('userId', { 
        timestamp: { $gte: last24h },
        status: 'completed'
      }),
      Payment.countDocuments({ status: 'pending' })
    ]);

    return {
      totalPayments,
      last24hPayments,
      last7dPayments,
      totalUsers,
      activeUsers24h: activeUsers24h.length,
      pendingPayments
    };
  }

  /**
   * Get predictive analytics
   */
  static async getPredictiveAnalytics() {
    const last90d = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    
    const monthlyData = await Payment.aggregate([
      { $match: { status: 'completed', timestamp: { $gte: last90d } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$timestamp" } },
          totalAmount: { $sum: "$amount" },
          transactionCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const growthRate = this.calculateGrowthRate(monthlyData);
    const nextMonthPrediction = this.predictNextMonth(monthlyData, growthRate);

    return {
      historicalData: monthlyData,
      growthRate,
      nextMonthPrediction,
      confidence: this.calculateConfidence(monthlyData)
    };
  }

  /**
   * Export data in various formats
   */
  static async exportData(format, startDate, endDate) {
    const data = await this.getPaymentTrends(startDate, endDate);
    
    if (format === 'excel') {
      const XLSX = require('xlsx');
      const wb = XLSX.utils.book_new();
      
      // Payment trends sheet
      const ws1 = XLSX.utils.json_to_sheet(data.dailyTrends);
      XLSX.utils.book_append_sheet(wb, ws1, 'Payment Trends');
      
      // Utility breakdown sheet
      const ws2 = XLSX.utils.json_to_sheet(data.utilityBreakdown);
      XLSX.utils.book_append_sheet(wb, ws2, 'Utility Breakdown');
      
      return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    }
    
    if (format === 'pdf') {
      const pdf = require('pdf-creator-node');
      const html = this.generatePDFReport(data);
      
      const document = {
        html: html,
        data: {},
        path: './payment-report.pdf',
        type: '',
      };
      
      return await pdf.create(document, { format: 'A4' });
    }
    
    throw new Error(`Unsupported export format: ${format}`);
  }

  /**
   * Process Stellar transaction and update analytics
   */
  static async processStellarTransaction(transaction) {
    try {
      // Extract payment details from Stellar transaction
      const payment = this.extractPaymentFromTransaction(transaction);
      
      if (payment) {
        // Create payment record
        const newPayment = new Payment({
          userId: payment.userId,
          amount: payment.amount,
          utilityType: payment.utilityType,
          transactionHash: transaction.hash,
          walletAddress: transaction.source_account,
          status: 'completed',
          metadata: payment.metadata
        });
        
        await newPayment.save();
        
        // Update user statistics
        await this.updateUserStats(payment.userId, payment.amount);
        
        return newPayment;
      }
    } catch (error) {
      console.error('Error processing Stellar transaction:', error);
      throw error;
    }
  }

  /**
   * Calculate growth rate
   */
  static calculateGrowthRate(data) {
    if (data.length < 2) return 0;
    const first = data[0];
    const last = data[data.length - 1];
    return ((last.totalAmount - first.totalAmount) / first.totalAmount) * 100;
  }

  /**
   * Predict next month's value
   */
  static predictNextMonth(data, growthRate) {
    if (data.length === 0) return 0;
    const lastMonth = data[data.length - 1];
    return lastMonth.totalAmount * (1 + growthRate / 100);
  }

  /**
   * Calculate prediction confidence
   */
  static calculateConfidence(data) {
    if (data.length < 3) return 50;
    const variance = this.calculateVariance(data.map(d => d.totalAmount));
    const mean = data.reduce((sum, d) => sum + d.totalAmount, 0) / data.length;
    const coefficientOfVariation = Math.sqrt(variance) / mean;
    return Math.max(20, Math.min(95, 100 - (coefficientOfVariation * 100)));
  }

  /**
   * Calculate variance
   */
  static calculateVariance(values) {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
  }

  /**
   * Generate PDF report HTML
   */
  static generatePDFReport(data) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>NEPA Analytics Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 40px; }
          .section { margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          th { background-color: #f8f9fa; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>NEPA Analytics Report</h1>
          <p>Generated on ${new Date().toLocaleDateString()}</p>
        </div>
        <div class="section">
          <h2>Payment Trends</h2>
          <table>
            <tr><th>Date</th><th>Transactions</th><th>Total Amount</th></tr>
            ${data.dailyTrends.map(day => 
              `<tr><td>${day._id}</td><td>${day.transactionCount}</td><td>${day.totalAmount.toFixed(2)} XLM</td></tr>`
            ).join('')}
          </table>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Extract payment details from Stellar transaction
   */
  static extractPaymentFromTransaction(transaction) {
    // This would extract payment details based on NEPA's transaction format
    // Implementation depends on how NEPA structures Stellar transactions
    return {
      userId: transaction.memo ? transaction.memo : 'unknown',
      amount: this.extractAmountFromTransaction(transaction),
      utilityType: this.extractUtilityTypeFromTransaction(transaction),
      metadata: {
        customerName: transaction.customer_name,
        accountNumber: transaction.account_number
      }
    };
  }

  /**
   * Extract amount from Stellar transaction
   */
  static extractAmountFromTransaction(transaction) {
    // Parse Stellar transaction to extract payment amount
    if (transaction.operations && transaction.operations.length > 0) {
      const paymentOp = transaction.operations.find(op => op.type === 'payment');
      return paymentOp ? parseFloat(paymentOp.amount) : 0;
    }
    return 0;
  }

  /**
   * Extract utility type from transaction
   */
  static extractUtilityTypeFromTransaction(transaction) {
    // Determine utility type based on transaction metadata
    if (transaction.memo && transaction.memo.toLowerCase().includes('electricity')) {
      return 'electricity';
    }
    return 'water'; // default
  }

  /**
   * Update user statistics
   */
  static async updateUserStats(userId, amount) {
    await User.findOneAndUpdate(
      { userId },
      { 
        $inc: { totalPayments: 1, totalAmount: amount },
        $set: { lastPaymentDate: new Date() }
      },
      { upsert: true }
    );
  }
}

module.exports = AnalyticsService;
