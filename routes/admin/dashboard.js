const express = require("express");

const router = express.Router();

const mongoose = require("mongoose");

const User = require("../../models/User");
const Subscription = require("../../models/Subscription");
const SubscriptionPlan = require("../../models/SubscriptionPlan");
const Payment = require("../../models/Payment");

let Order = null;
let Product = null;

try {
  Order = require("../../models/Order");
} catch (error) {
  console.warn(
    "Order model was not loaded by admin dashboard."
  );
}

try {
  Product = require("../../models/Product");
} catch (error) {
  console.warn(
    "Product model was not loaded by admin dashboard."
  );
}

 
  const protect = require("../../middleware/admin/auth");

/* ============================================================
   ADMIN DASHBOARD
============================================================ */

router.get(
  "/",
  protect,
  async (req, res) => {
    try {
      const startOfMonth =
        new Date();

      startOfMonth.setDate(1);
      startOfMonth.setHours(
        0,
        0,
        0,
        0
      );

      const [
        users,
        activeSubscriptions,
        monthlyRevenue,
        pendingPayments,
        failedPayments,
        recentPayments,
        recentUsers,
        subscriptionBreakdown,
        orders,
        products,
      ] = await Promise.all([
        User.countDocuments(),

        Subscription.countDocuments({
          status: "active",
        }),

        Payment.aggregate([
          {
            $match: {
              status: "paid",
              createdAt: {
                $gte: startOfMonth,
              },
            },
          },

          {
            $group: {
              _id: null,

              total: {
                $sum: "$amount",
              },
            },
          },
        ]),

        Payment.countDocuments({
          status: "pending",
        }),

        Payment.countDocuments({
          status: "failed",
        }),

        Payment.find({})
          .sort({
            createdAt: -1,
          })
          .limit(8)
          .select(
            "_id provider providerPaymentId amount currency status createdAt"
          )
          .lean(),

        User.find({})
          .sort({
            createdAt: -1,
          })
          .limit(8)
          .select(
            "_id username fullName email createdAt"
          )
          .lean(),

        Subscription.aggregate([
          {
            $match: {
              status: "active",
            },
          },

          {
            $group: {
              _id: "$plan",
              count: {
                $sum: 1,
              },
            },
          },
        ]),

        Order
          ? Order.countDocuments()
          : 0,

        Product
          ? Product.countDocuments({
              isDeleted: false,
            })
          : 0,
      ]);

      const planIds =
        subscriptionBreakdown
          .map((item) => item._id)
          .filter(Boolean);

      const plans =
        planIds.length
          ? await SubscriptionPlan.find({
              _id: {
                $in: planIds,
              },
            })
              .select(
                "_id name slug"
              )
              .lean()
          : [];

      const planMap =
        new Map(
          plans.map((plan) => [
            String(plan._id),
            plan,
          ])
        );

      const normalizedBreakdown =
        subscriptionBreakdown.map(
          (item) => {
            const plan =
              planMap.get(
                String(item._id)
              );

            return {
              name:
                plan?.name ||
                "Unknown plan",

              count:
                item.count,
            };
          }
        );

      return res.json({
        success: true,

        data: {
          users,

          activeSubscriptions,

          monthlyRevenue:
            monthlyRevenue[0]
              ?.total || 0,

          orders,

          products,

          pendingPayments,

          failedPayments,

          recentPayments,

          recentUsers,

          subscriptionBreakdown:
            normalizedBreakdown,
        },
      });
    } catch (error) {
      console.error(
        "ADMIN DASHBOARD ERROR:",
        error
      );

      return res.status(500).json({
        success: false,

        message:
          "Unable to load admin dashboard.",
      });
    }
  }
);

module.exports = router;