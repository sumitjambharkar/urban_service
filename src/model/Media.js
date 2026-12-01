import mongoose, { Schema } from "mongoose";

const mediaSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: String,
    filename: String,
    title: String,
    alt: String,
    mime: String,
    width: Number,
    height: Number,
    bytes: Number,
    uploadedBy: String,
  },
  { timestamps: true }
);

const Media = mongoose.models.Media || mongoose.model("Media", mediaSchema);
export default Media;
