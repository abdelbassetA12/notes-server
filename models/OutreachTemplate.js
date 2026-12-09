const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true, trim: true },
  channel: { type: String, enum: ["instagram", "whatsapp", "email", "facebook", "tiktok", "other"], default: "instagram" },
  subject: { type: String, trim: true, default: "" },
  body: { type: String, required: true },
  // Optional for backward compatibility with templates created before language selection.
  language: { type: String, trim: true, default: "en" },
  favorite: { type: Boolean, default: false }
}, { timestamps: true });
schema.index({ user: 1, updatedAt: -1 });
module.exports = mongoose.model("OutreachTemplate", schema);
