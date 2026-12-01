import mongoose, { Schema } from "mongoose";

const categorySchema = new Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String },
    type: { type: String, enum: ["posts", "services"], default: "posts" },
    seoTitle: String,
    seoDescription: String,
  },
  { timestamps: true }
);
categorySchema.index({ type: 1, slug: 1 }, { unique: true });

const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
export default Category;
