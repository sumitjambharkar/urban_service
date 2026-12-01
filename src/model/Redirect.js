import mongoose, { Schema } from "mongoose";

const redirectSchema = new Schema(
  {
    from: { type: String, required: true, unique: true },
    to: { type: String, required: true },
    type: { type: Number, enum: [301, 302], default: 301 },
    active: { type: Boolean, default: true },
    note: String,
  },
  { timestamps: true }
);

const Redirect = mongoose.models.Redirect || mongoose.model("Redirect", redirectSchema);
export default Redirect;
