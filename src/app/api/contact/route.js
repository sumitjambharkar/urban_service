import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Contact from "@/model/Contact";
import { getSettings } from "@/libs/settings";
const nodemailer = require("nodemailer");

connectDatabase();

const escapeHtml = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// SMTP credentials come from env vars (SMTP_USER / SMTP_PASS). The recipient is
// editable in the admin under Settings → General → Notification email.
const sendEmailMailer = async ({ name, number, message, email }) => {
  try {
    const user = process.env.SMTP_USER || "sumit.techdeveloper@gmail.com";
    const pass = process.env.SMTP_PASS || "wbiizcgbwakkbmzo";
    const settings = await getSettings();
    const to = settings.general.notificationEmail;
    if (!to) return;
    const transport = nodemailer.createTransport({
      service: "Gmail",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });
    transport.sendMail(
      {
        from: user,
        to,
        replyTo: email,
        subject: `New Enquiry - ${settings.general.siteName}`,
        html: `<p><b>Full name:</b> ${escapeHtml(name)}</p><p><b>Number:</b> ${escapeHtml(number)}</p><p><b>Email:</b> ${escapeHtml(email)}</p><p><b>Message:</b> ${escapeHtml(message)}</p>`,
      },
      (error, info) => {
        if (error) console.log(error);
        else console.log("mail has been send -", info.response);
      }
    );
  } catch (error) {
    console.log(error.message);
  }
};

export async function POST(request) {
  try {
    const { name, number, message, email } = await request.json();
    const contact = new Contact({ name, number, message, email, status: "new" });
    await contact.save();
    sendEmailMailer({ name, number, message, email });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error saving contact:", error);
    return NextResponse.json("Error saving contact", { status: 500 });
  }
}
