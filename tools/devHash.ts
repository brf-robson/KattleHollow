/**
 * Prints DEV_KEY_HASH for a new dev mode passphrase (see src/game/devMode.ts).
 * Usage: npm run dev-hash -- "a long phrase only you know"
 */
import { deriveDevKeyHash } from '../src/game/devMode';

const phrase = process.argv.slice(2).join(' ').trim();
if (phrase.length < 16) {
  console.error('Use a phrase of at least 16 characters, e.g. npm run dev-hash -- "five random words 123"');
  process.exit(1);
}
console.log(`export const DEV_KEY_HASH = '${deriveDevKeyHash(phrase)}';`);
