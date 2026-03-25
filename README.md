# 🎯 Analytics Dashboard for NEPA Platform

## 📋 Issue #127 Solution

This branch adds a comprehensive analytics dashboard to the NEPA decentralized utility payment platform, providing real-time insights, predictive analytics, and business intelligence for utility payments made using Stellar blockchain.

## ✅ Features Implemented

### Core Analytics
- **Real-time Metrics**: Live payment volume, active users, and transaction status
- **Payment Trends**: Historical payment data with interactive charts
- **User Analytics**: User growth, engagement metrics, and top users
- **Utility Breakdown**: Payment distribution between electricity and water utilities

### Advanced Features
- **Predictive Analytics**: ML-based payment pattern predictions
- **Custom Date Filtering**: Flexible date range selection
- **Export Functionality**: Excel and PDF report generation
- **Real-time Updates**: WebSocket-powered live data streaming
- **Responsive Design**: Mobile-friendly modern UI

## 🏗️ Integration

### Add to existing NEPA structure:
```bash
# Copy analytics files to main project
cp -r analytics/ ./path/to/nepa/analytics/
```

### Database Models (add to existing models):
```javascript
// models/Payment.js
const PaymentSchema = new mongoose.Schema({
  userId: String,
  amount: Number,
  currency: { type: String, default: 'XLM' },
  utilityType: { type: String, enum: ['electricity', 'water'] },
  transactionHash: String,
  timestamp: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'completed', 'failed'] },
  walletAddress: String,
  metadata: Object
});

// models/User.js
const UserSchema = new mongoose.Schema({
  userId: String,
  email: String,
  registrationDate: { type: Date, default: Date.now },
  totalPayments: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  lastPaymentDate: Date,
  isActive: { type: Boolean, default: true }
});
```

### API Routes (add to existing server):
```javascript
// routes/analytics.js
const express = require('express');
const router = express.Router();
const AnalyticsService = require('../services/analytics');

router.get('/payment-trends', AnalyticsService.getPaymentTrends);
router.get('/user-metrics', AnalyticsService.getUserMetrics);
router.get('/real-time', AnalyticsService.getRealTimeMetrics);
router.get('/predictive', AnalyticsService.getPredictiveAnalytics);
router.get('/export/:type', AnalyticsService.exportData);

module.exports = router;
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install chart.js socket.io xlsx pdf-creator-node
```

### 2. Add to Main Server
```javascript
// In your main server.js
const analyticsRoutes = require('./routes/analytics');
app.use('/api/analytics', analyticsRoutes);
```

### 3. Add Frontend
```html
<!-- Add to your main HTML or serve separately -->
<script src="/analytics/dashboard.js"></script>
```

## 📊 Dashboard Components

### Real-time Metrics
- Total payments counter
- Active users (24h)
- 24h volume
- Pending transactions

### Interactive Charts
- Payment trends (dual-axis line chart)
- Utility breakdown (doughnut chart)
- User growth (bar chart)
- Predictive analytics (forecast chart)

### Data Tables
- Top users by volume
- Transaction details
- Export functionality

## 🔧 Configuration

Add to your `.env`:
```env
# Analytics
ANALYTICS_ENABLED=true
REAL_TIME_INTERVAL=30000
EXPORT_CACHE_TTL=300
```

## 📈 API Endpoints

All endpoints are prefixed with `/api/analytics`:

- `GET /payment-trends` - Payment trends data
- `GET /user-metrics` - User analytics
- `GET /real-time` - Real-time metrics
- `GET /predictive` - Predictive analytics
- `GET /export/:type` - Export reports (excel/pdf)

## 🎯 Impact

This analytics dashboard provides:
- **Better Business Insights**: Real-time visibility into payment patterns
- **Data-Driven Decisions**: Comprehensive analytics for strategic planning
- **User Engagement**: Detailed user behavior analysis
- **Operational Efficiency**: Automated reporting and monitoring

## 🔗 Integration with Stellar

The dashboard integrates seamlessly with NEPA's Stellar payments:

```javascript
// Monitor Stellar transactions
const StellarSdk = require('stellar-sdk');
const server = new StellarSdk.Horizon.Server(process.env.STELLAR_HORIZON_URL);

server.transactions()
  .forAccount(process.env.NEPA_WALLET_ADDRESS)
  .cursor('now')
  .stream({
    onmessage: (transaction) => {
      // Update analytics in real-time
      updateAnalyticsMetrics(transaction);
    }
  });
```

## 📱 Responsive Design

- Desktop: Full dashboard experience
- Tablet: Optimized layout
- Mobile: Compact view with essential metrics

## 🔒 Security

- Input validation and sanitization
- XSS protection
- CORS configuration
- Rate limiting

## 📋 Testing

```bash
# Generate sample data
node scripts/generate-analytics-data.js

# Run tests
npm test analytics
```

---

**This implementation resolves #127 - Advanced Analytics Dashboard**
