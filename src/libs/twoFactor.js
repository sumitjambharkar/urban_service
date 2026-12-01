import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "@/model/User";

/* ------------------------------------------------------------------ *
 * Server-side two-factor authentication helpers (RFC 6238 TOTP).
 * No secret is ever returned from an API except the one-time setup key.
 * ------------------------------------------------------------------ */

const STEP_SECONDS = 30;
const DIGITS = 6;
const WINDOW = 1; // accept previous/next 30s step to tolerate clock drift
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCK_MINUTES = 15;
export const BACKUP_CODE_COUNT = 10;

/* ---------- key material ---------- */
const masterSecret = () => {
  const s = process.env.TWO_FACTOR_ENCRYPTION_KEY || process.env.REFRESH_TOKEN_SECRET;
  if (!s) throw new Error("Set TWO_FACTOR_ENCRYPTION_KEY (or REFRESH_TOKEN_SECRET) to use two-factor authentication.");
  return s;
};
const deriveKey = (purpose) => crypto.createHash("sha256").update(`${purpose}:${masterSecret()}`).digest();

/* ---------- secret encryption at rest (AES-256-GCM) ---------- */
export function encryptSecret(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveKey("2fa-secret"), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), enc.toString("base64")].join(":");
}

export function decryptSecret(stored) {
  const [v, iv, tag, data] = String(stored || "").split(":");
  if (v !== "v1") throw new Error("Unsupported secret format");
  const decipher = crypto.createDecipheriv("aes-256-gcm", deriveKey("2fa-secret"), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
}

/* ---------- base32 + TOTP ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

const base32Encode = (buf) => {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
};

const base32Decode = (str) => {
  let bits = 0, value = 0;
  const out = [];
  for (const ch of str.replace(/=+$/, "").toUpperCase()) {
    const idx = B32.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32");
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
};

export const generateSecret = () => base32Encode(crypto.randomBytes(20)); // 160-bit

const hotp = (secret, counter) => {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", base32Decode(secret)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const bin = ((hmac[offset] & 0x7f) << 24) | (hmac[offset + 1] << 16) | (hmac[offset + 2] << 8) | hmac[offset + 3];
  return String(bin % 10 ** DIGITS).padStart(DIGITS, "0");
};

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Returns the matching time-step (number) or null.
export function matchTotp(secret, code, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const step = Math.floor(now / 1000 / STEP_SECONDS);
  for (let w = -WINDOW; w <= WINDOW; w++) {
    if (safeEqual(hotp(secret, step + w), code)) return step + w;
  }
  return null;
}

export const otpauthUrl = ({ secret, email, issuer }) =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`;

/* ---------- backup (recovery) codes ---------- */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const hashBackup = (code) => crypto.createHmac("sha256", deriveKey("2fa-backup")).update(code).digest("hex");
export const normalizeBackup = (input) => String(input || "").toUpperCase().replace(/[\s-]/g, "");

export function generateBackupCodes(n = BACKUP_CODE_COUNT) {
  const plain = Array.from({ length: n }, () => {
    const raw = Array.from({ length: 10 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join("");
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
  return { plain, hashed: plain.map((c) => hashBackup(normalizeBackup(c))) };
}

/* ---------- short-lived login challenge (after password, before OTP) ---------- */
export const signChallenge = (userId) =>
  jwt.sign({ id: String(userId), purpose: "2fa-login" }, deriveKey("2fa-challenge"), { expiresIn: "5m" });

export function verifyChallenge(token) {
  const decoded = jwt.verify(token, deriveKey("2fa-challenge"));
  if (decoded.purpose !== "2fa-login") throw new Error("Wrong token");
  return decoded.id;
}

/* ---------- brute-force protection (per account, persisted) ---------- */
export const isLocked = (user) => !!user?.security?.lockUntil && user.security.lockUntil > new Date();
export const lockedSeconds = (user) => Math.max(1, Math.ceil((user.security.lockUntil - Date.now()) / 1000));

export async function recordFailure(userId) {
  const u = await User.findByIdAndUpdate(userId, { $inc: { "security.failedAttempts": 1 } }, { new: true }).select("security");
  if (u?.security?.failedAttempts >= MAX_FAILED_ATTEMPTS) {
    await User.updateOne(
      { _id: userId },
      { $set: { "security.lockUntil": new Date(Date.now() + LOCK_MINUTES * 60 * 1000), "security.failedAttempts": 0 } }
    );
  }
}

export const clearFailures = (userId) =>
  User.updateOne({ _id: userId }, { $set: { "security.failedAttempts": 0 }, $unset: { "security.lockUntil": 1 } });

/**
 * Verify a TOTP or backup code for a user document loaded with the secret fields
 * (`.select("+twoFactor.secret +twoFactor.backupCodes +twoFactor.lastUsedStep")`).
 * Consumes backup codes and blocks TOTP replay. Returns "totp" | "backup" | null.
 */
export async function verifySecondFactor(user, input) {
  const tf = user.twoFactor || {};
  if (!tf.enabled || !tf.secret) return null;
  const raw = String(input || "").trim();

  if (/^\d{3}\s?\d{3}$/.test(raw)) {
    const step = matchTotp(decryptSecret(tf.secret), raw.replace(/\s/g, ""));
    if (step === null) return null;
    // atomic replay guard: a time-step can be used only once
    const res = await User.updateOne(
      { _id: user._id, $or: [{ "twoFactor.lastUsedStep": { $lt: step } }, { "twoFactor.lastUsedStep": { $exists: false } }, { "twoFactor.lastUsedStep": null }] },
      { $set: { "twoFactor.lastUsedStep": step } }
    );
    return res.modifiedCount === 1 ? "totp" : null;
  }

  const code = normalizeBackup(raw);
  if (code.length !== 10) return null;
  const hash = hashBackup(code);
  const found = (tf.backupCodes || []).find((h) => safeEqual(h, hash));
  if (!found) return null;
  // atomic single-use removal
  const res = await User.updateOne({ _id: user._id, "twoFactor.backupCodes": found }, { $pull: { "twoFactor.backupCodes": found } });
  return res.modifiedCount === 1 ? "backup" : null;
}

export const SECRET_FIELDS = "+twoFactor.secret +twoFactor.pendingSecret +twoFactor.backupCodes +twoFactor.lastUsedStep";
