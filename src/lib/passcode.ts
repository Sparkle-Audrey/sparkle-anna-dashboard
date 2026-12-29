import { scryptSync, timingSafeEqual } from "node:crypto";

const SALT = "b1d3404a08cd0aa721ce17e7570ac515";
const KEYLEN = 32;
const HASH_EXACT = Buffer.from("e1585ed0696b155451e5e3e2d360d7725df4a23f67f8638d9795b51638bcfdc5", "hex");
const HASH_FOLDED = Buffer.from("7a3b1f8cf129c1a9b3a47077607581f1a1536bc728917c3f288fd9d147630280", "hex");

function digest(value: string): Buffer {
  return scryptSync(value, SALT, KEYLEN);
}

function matches(left: Buffer, right: Buffer): boolean {
  return left.length === right.length && timingSafeEqual(left, right);
}

export function passcodeMatches(candidate: string): boolean {
  const exact = matches(digest(candidate), HASH_EXACT);
  const folded = matches(digest(candidate.toLowerCase()), HASH_FOLDED);
  return exact || folded;
}
