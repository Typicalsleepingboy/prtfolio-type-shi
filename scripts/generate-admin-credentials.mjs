import { randomBytes, scryptSync } from 'node:crypto';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });
const password = process.argv[2] || (await rl.question('Enter admin password (min 12 chars): '));
rl.close();

if (!password || password.length < 12) {
  console.error('Password must be at least 12 characters.');
  process.exit(1);
}

const salt = randomBytes(16).toString('hex');
const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
const sessionSecret = randomBytes(32).toString('hex');
const suggestedSlug = `studio-${randomBytes(8).toString('hex')}`;

console.log('\nPaste these values into your .env file:\n');
console.log(`ADMIN_SECRET_PATH=${suggestedSlug}`);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt}:${derived}`);
console.log(`SESSION_SECRET=${sessionSecret}`);
