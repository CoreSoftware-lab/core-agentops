import crypto from "crypto";
export function hashKey(raw: string) { return crypto.createHash("sha256").update(raw).digest("hex"); }
export function genKey() { return "ak_" + crypto.randomBytes(24).toString("hex"); }
