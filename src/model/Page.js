import mongoose, { Schema } from "mongoose";
import { contentFields } from "./contentFields";

const pageSchema = new Schema(
  { ...contentFields, template: { type: String, enum: ["default", "full-width"], default: "default" } },
  { timestamps: true }
);

const Page = mongoose.models.Page || mongoose.model("Page", pageSchema);

export default Page;
