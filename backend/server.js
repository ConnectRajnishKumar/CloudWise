const path = require('path');
const dotenv = require('dotenv');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const { connectDB, getDatabaseStatus } = require('./config/db');
const { getGitCommit } = require('./utils/getGitCommit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const configRoutes = require('./routes/configRoutes');
const estimateRoutes = require('./routes/estimateRoutes');
const simulateRoutes = require('./routes/simulateRoutes');
const scenarioRoutes = require('./routes/scenarioRoutes');

// Load environment variables from backend/.env
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Trust first proxy (required on Render/Vercel so rate limiting sees real client IPs)
app.set('trust proxy', 1);

// Allowed origins for CORS (supports comma-separated origins in CLIENT_URL)
const defaultOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const configuredOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  : defaultOrigins;

// Security headers
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (curl, Postman, health checks)
      if (!origin || configuredOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`Origin ${origin} is not allowed by CORS.`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON and URL-encoded bodies with a safe size limit
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Rate limiting for API endpoints (100 requests per 15 minutes per IP)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP. Please try again later.',
      statusCode: 429,
    },
  },
});
app.use('/api', apiLimiter);

// Basic API info route
app.get('/', (_req, res) => {
  res.status(200).json({
    project: 'CloudWise',
    description: 'Cloud Service Model & Cost Advisor API (ABES 25VA302)',
    database: getDatabaseStatus(),
  });
});

// Required hackathon health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    project: 'CloudWise',
    roll_no: process.env.ROLL_NO || 'NOT_CONFIGURED',
    problem: 2,
    commit: getGitCommit(),
  });
});

// API Routes
app.use('/api/config', configRoutes);
app.use('/api/estimate', estimateRoutes);
app.use('/api/simulate', simulateRoutes);
app.use('/api/scenarios', scenarioRoutes);

// 404 and centralized error handlers (must stay last)
app.use(notFoundHandler);
app.use(errorHandler);

/**
 * Starts the HTTP server after attempting the MongoDB connection.
 */
async function startServer() {
  await connectDB();

  app.listen(PORT, () => {
    console.log(
      `[Server] CloudWise API running on http://localhost:${PORT} (${process.env.NODE_ENV || 'development'})`
    );
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
