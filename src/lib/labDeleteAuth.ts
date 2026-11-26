import { timingSafeEqual } from "node:crypto";

export function doesLabDeletePasswordMatch(submittedPassword: unknown, configuredPassword: string): boolean {
  if (typeof submittedPassword !== "string" || !submittedPassword || !configuredPassword) return false;

  const submittedBuffer = Buffer.from(submittedPassword);
  const configuredBuffer = Buffer.from(configuredPassword);
  return submittedBuffer.length === configuredBuffer.length && timingSafeEqual(submittedBuffer, configuredBuffer);
}
