import mongoose, { Schema } from "mongoose";

// One document per settings group: general, seo, social, scripts, home, menus
const settingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

const Setting = mongoose.models.Setting || mongoose.model("Setting", settingSchema);
export default Setting;
