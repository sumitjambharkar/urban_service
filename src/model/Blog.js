import mongoose, { Schema } from "mongoose";
import { contentFields } from "./contentFields";

// "Posts". `name` is the post title (kept for backwards compatibility).
const blogSchema = new Schema(contentFields, { timestamps: true });

const Blog = mongoose.models.Blog || mongoose.model("Blog", blogSchema);

export default Blog;
