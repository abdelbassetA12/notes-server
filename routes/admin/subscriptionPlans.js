
const express = require("express");
const mongoose = require("mongoose");
const Joi = require("joi");

const SubscriptionPlan = require("../../models/SubscriptionPlan");
const protect = require("../../middleware/admin/auth");

const router = express.Router();

router.use(protect);

const featureSchema = Joi.object({
  key: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9_]+$/)
    .max(80)
    .required(),

  label: Joi.string()
    .trim()
    .max(100)
    .allow("")
    .default(""),

  enabled: Joi.boolean().default(true)
});

const planSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  slug: Joi.string()
    .trim()
    .lowercase()
    .pattern(/^[a-z0-9-]+$/)
    .max(50)
    .required(),

  description: Joi.string().trim().max(500).allow("").default(""),
  isFree: Joi.boolean().default(false),

  pricing: Joi.object({
    monthly: Joi.number().min(0).required(),
    yearly: Joi.number().min(0).required(),
    currency: Joi.string()
      .trim()
      .uppercase()
      .length(3)
      .required()
  }).required(),

  trialDays: Joi.number().integer().min(0).max(365).default(0),

  features: Joi.array()
    .items(featureSchema)
    .unique("key")
    .default([]),

  limits: Joi.object({
    products: Joi.number().integer().min(-1).required(),
    links: Joi.number().integer().min(-1).required(),
    storage: Joi.number().min(-1).required(),
    teamMembers: Joi.number().integer().min(-1).required()
  }).required(),

  sortOrder: Joi.number().integer().min(0).default(0),
  active: Joi.boolean().default(true),
  featured: Joi.boolean().default(false),

  providerPrices: Joi.array()
    .items(
      Joi.object({
        provider: Joi.string()
          .trim()
          .lowercase()
          .valid("paddle", "stripe", "polar", "lemonsqueezy")
          .required(),

        monthlyPriceId: Joi.string().trim().allow("").default(""),
        yearlyPriceId: Joi.string().trim().allow("").default("")
      })
    )
    .default([])
});

function validatePlan(body) {
  const { error, value } = planSchema.validate(body, {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    return {
      error: error.details.map((item) => item.message).join("، ")
    };
  }

  if (value.isFree) {
    value.pricing.monthly = 0;
    value.pricing.yearly = 0;
    value.trialDays = 0;
  }

  return { value };
}

// GET /api/admin/subscription-plans
router.get("/", async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find()
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    return res.json({ success: true, plans });
  } catch (error) {
    console.error("ADMIN PLANS LIST:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load subscription plans."
    });
  }
});

// POST /api/admin/subscription-plans
router.post("/", async (req, res) => {
  try {
    const { error, value } = validatePlan(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    const existing = await SubscriptionPlan.findOne({
      $or: [{ slug: value.slug }, { name: value.name }]
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A plan with this name or slug already exists."
      });
    }

    const plan = await SubscriptionPlan.create(value);

    return res.status(201).json({
      success: true,
      message: "Plan created successfully.",
      plan
    });
  } catch (error) {
    console.error("ADMIN CREATE PLAN:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create plan."
    });
  }
});

// PUT /api/admin/subscription-plans/:id
router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID."
      });
    }

    const { error, value } = validatePlan(req.body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error
      });
    }

    const duplicate = await SubscriptionPlan.findOne({
      _id: { $ne: req.params.id },
      $or: [{ slug: value.slug }, { name: value.name }]
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Another plan already uses this name or slug."
      });
    }

    const plan = await SubscriptionPlan.findByIdAndUpdate(
      req.params.id,
      { $set: value },
      { new: true, runValidators: true }
    );

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found."
      });
    }

    return res.json({
      success: true,
      message: "Plan updated successfully.",
      plan
    });
  } catch (error) {
    console.error("ADMIN UPDATE PLAN:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update plan."
    });
  }
});

// PATCH /api/admin/subscription-plans/:id/status
// إيقاف الخطة بدلاً من حذفها نهائياً.
router.patch("/:id/status", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID."
      });
    }

    if (typeof req.body.active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "active must be true or false."
      });
    }

    const plan = await SubscriptionPlan.findByIdAndUpdate(
      req.params.id,
      { $set: { active: req.body.active } },
      { new: true, runValidators: true }
    );

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan not found."
      });
    }

    return res.json({
      success: true,
      message: plan.active ? "Plan activated." : "Plan deactivated.",
      plan
    });
  } catch (error) {
    console.error("ADMIN PLAN STATUS:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update plan status."
    });
  }
});

module.exports = router;