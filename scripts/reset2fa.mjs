// Emergency recovery: turn off two-factor authentication for one account when the
// authenticator AND the recovery codes are lost (e.g. the only administrator).
// Needs direct server/database access, so only someone who controls the deployment can run it.
//
//   npm run reset:2fa -- admin@example.com
import mongoose from "mongoose";

const email = (process.argv[2] || "").trim();
if (!email) {
  console.error("Usage: npm run reset:2fa -- <user-email>");
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not set.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const users = mongoose.connection.collection("users");
const res = await users.updateOne(
  { email },
  {
    $set: { "twoFactor.enabled": false, "security.failedAttempts": 0, refreshToken: null },
    $unset: {
      "twoFactor.secret": "",
      "twoFactor.pendingSecret": "",
      "twoFactor.backupCodes": "",
      "twoFactor.lastUsedStep": "",
      "twoFactor.enabledAt": "",
      "security.lockUntil": "",
    },
  }
);
console.log(res.matchedCount ? `Two-factor authentication reset for ${email}. Log in with the password, then set it up again.` : `No user found with email ${email}.`);
await mongoose.disconnect();
