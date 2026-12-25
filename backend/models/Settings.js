const mongoose = require("mongoose");

const mixed = (def) => ({ type: mongoose.Schema.Types.Mixed, default: def });

// One document holds every store setting Khansa edits from the admin panel:
// contact details, delivery zones and slots, payment accounts, flavours,
// cake styles, add-ons, coupons, classes and policies.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "store", unique: true },
    brand: mixed({}),
    announcement: mixed({}),
    ordering: mixed({}),
    delivery: mixed({}),
    payment: mixed({}),
    flavours: mixed([]),
    styles: mixed([]),
    occasions: mixed([]),
    addons: mixed([]),
    coupons: mixed([]),
    classes: mixed({}),
    policies: mixed({}),
    servingGuide: mixed([]),
  },
  { timestamps: true, minimize: false }
);

module.exports = mongoose.model("Settings", settingsSchema);
