import mongoose, { Schema } from "mongoose";
import { contentFields } from "./contentFields";

// "Service posts" (long-form service content).
const serviceSchema = new Schema(
  { ...contentFields, service: { type: String } },
  { timestamps: true }
);

const Service = mongoose.models.Service || mongoose.model("Service", serviceSchema);

export default Service;
