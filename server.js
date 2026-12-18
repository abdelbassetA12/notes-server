 
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const authAdminRoutes = require("./routes/admin/auth");

const adminSubscriptionPlansRoutes = require("./routes/admin/subscriptionPlans");
const adminDashboardRoutes =
  require("./routes/admin/dashboard");

 



const subscriptionRoutes =
  require("./routes/subscriptions");

const subscriptionWebhooks =
  require("./routes/subscriptionWebhooks");

const app = express();

/**
 * |--------------------------------------------------------------------------
 * Security
 * |--------------------------------------------------------------------------
 */
app.set("trust proxy", 1);

app.use(cookieParser());

app.use(helmet());

/**
 * |--------------------------------------------------------------------------
 * CORS
 * |--------------------------------------------------------------------------
 */
 
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.ADMIN_CLIENT_URL
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true
  })
);
 

 /*
app.use(
  cors({
    origin: process.env.ADMIN_CLIENT_URL,
    credentials: true
  })
);
*/
 

/**
 * |--------------------------------------------------------------------------
 * General Rate Limit
 * |--------------------------------------------------------------------------
 */

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});

app.use(limiter);

/**
 * |--------------------------------------------------------------------------
 * Subscription Webhooks
 * |--------------------------------------------------------------------------
 *
 * مهم جدًا:
 *
 * Stripe يحتاج Raw Body للتحقق من Webhook Signature.
 *
 * لذلك نستخدم express.raw() لهذا المسار
 * قبل express.json().
 *
 * |--------------------------------------------------------------------------
 */

app.use(
  "/api/subscription-webhooks",
  express.raw({
    type: "application/json",
    limit: "10mb"
  })
);

/**
 * |--------------------------------------------------------------------------
 * JSON Body
 * |--------------------------------------------------------------------------
 *
 * جميع Routes العادية تستخدم JSON.
 *
 * Webhook Route تم التعامل معه أعلاه
 * باستخدام express.raw().
 *
 * |--------------------------------------------------------------------------
 */

app.use(
  express.json({
    limit: "10mb"
  })
);

/**
 * |--------------------------------------------------------------------------
 * Authentication
 * |--------------------------------------------------------------------------
 */

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    
  });
});

app.use(
  "/api/authadmin",
  authAdminRoutes
);
app.use(
  "/api/admin/subscription-plans",
  adminSubscriptionPlansRoutes
);
 

app.use(
  "/api/authadmin",
  authAdminRoutes
);
app.use(
  "/api/admin/subscription-plans",
  adminSubscriptionPlansRoutes
);
 

app.use(
  "/api/auth/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10
  })
);
app.use(
  "/api/admin/dashboard",
  adminDashboardRoutes
);
app.use(
  "/api/auth",
  require("./routes/auth")
);

app.use(
  "/api/profile",
  require("./routes/profile")
);

/**
 * |--------------------------------------------------------------------------
 * Tasks System
 * |--------------------------------------------------------------------------
 */

app.use(
  "/api/occurrences",
  require("./routes/occurrences")
);

app.use(
  "/api/dashboard",
  require("./routes/dashboard")
);

app.use(
  "/api/categories",
  require("./routes/categories")
);

app.use(
  "/api/tasks",
  require("./routes/tasks")
);

/**
 * |--------------------------------------------------------------------------
 * Subscriptions
 * |--------------------------------------------------------------------------
 */

app.use(
  "/api/subscriptions",
  subscriptionRoutes
);

/**
 * |--------------------------------------------------------------------------
 * Subscription Webhooks
 * |--------------------------------------------------------------------------
 */

app.use(
  "/api/subscription-webhooks",
  subscriptionWebhooks
);

/**
 * |--------------------------------------------------------------------------
 * Other Routes
 * |--------------------------------------------------------------------------
 */

app.use(
  "/api/job-leads",
  require("./routes/jobLeads")
);

app.use(
  "/api/email-templates",
  require("./routes/emailTemplates")
);

app.use("/api/outreach", require("./routes/outreach"));

/**
 * |--------------------------------------------------------------------------
 * MongoDB
 * |--------------------------------------------------------------------------
 */

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log(
      "MongoDB Connected Successfully"
    );
  })
  .catch((err) => {
    console.error(
      "MongoDB Connection Error:",
      err
    );
  });

/**
 * |--------------------------------------------------------------------------
 * HTTP Server
 * |--------------------------------------------------------------------------
 */

const server =
  http.createServer(app);

const PORT =
  process.env.PORT || 5000;

/**
 * |--------------------------------------------------------------------------
 * Start Server
 * |--------------------------------------------------------------------------
 */

server.listen(
  PORT,
  () => {
    console.log(
      `🚀 Server running on port ${PORT}`
    );
  }
);
 
