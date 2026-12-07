export type MinedBlock = {
  height: number;
  prev: string;
  nonce: number;
  hash: string;
};

export const GENESIS_PREV = "0".repeat(64);
/** Leading hex zeros required: ~4096 attempts on average. */
export const TARGET_PREFIX = "000";

/** hash256 from the book: two rounds of SHA-256, as hex. */
export async function hash256(text: string) {
  const first = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  const second = new Uint8Array(await crypto.subtle.digest("SHA-256", first));
  return Array.from(second, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Chosen so the first blocks take a few thousand attempts, not tens of thousands. */
const VERSION = "v199";

/** Simplified header: version, previous hash, height and nonce. */
export const hashBlock = (prev: string, height: number, nonce: number) =>
  hash256(`${VERSION}:${prev}:${height}:${nonce}`);

export const meetsTarget = (hash: string) => hash.startsWith(TARGET_PREFIX);
