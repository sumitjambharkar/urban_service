import mongoose, { Schema } from "mongoose";

const contactSchema = new Schema(
  {
    name: String,
    number: String,
    message: String,
    email: String,
    status: { type: String, enum: ["new", "read", "archived"], default: "new" },
    note: String,
  },
  { timestamps: true }
);

const Contact = mongoose.models.Contact || mongoose.model("Contact", contactSchema);

export default Contact;
