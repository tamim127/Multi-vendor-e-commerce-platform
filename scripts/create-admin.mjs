/**
 * Creates an administrator. There is no default password and none is ever printed.
 *
 *   node scripts/create-admin.mjs --email you@company.com [--first Ada --last Lovelace]
 *        [--role super_admin] [--promote]
 *
 * The password is read from the ADMIN_PASSWORD environment variable, or asked for on a
 * terminal without echo. --promote turns an existing account into an admin; it always sets
 * the new password and signs out every session, so whoever registered the address before
 * loses access.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import pg from 'pg';
import argon2 from 'argon2';

const ROLES = [
  'super_admin',
  'catalog_manager',
  'order_manager',
  'support_lead',
  'finance_manager',
  'compliance_officer',
];

function loadEnv() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (const name of ['.env.local', '.env']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const match = line.trim().match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^["']|["']$/g, '');
      }
    }
  }
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (text) => {
      if (!muted) process.stdout.write(text);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
    muted = true;
  });
}

function passwordProblem(password) {
  if (password.length < 12 || password.length > 128) return 'use 12 to 128 characters';
  if (![/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].every((re) => re.test(password))) {
    return 'include lower case, upper case, a number and a symbol';
  }
  return null;
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: 'string' },
      first: { type: 'string', default: 'Platform' },
      last: { type: 'string', default: 'Admin' },
      role: { type: 'string', default: 'super_admin' },
      promote: { type: 'boolean', default: false },
    },
  });

  const email = values.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('--email is required');
  if (!ROLES.includes(values.role)) throw new Error(`--role must be one of: ${ROLES.join(', ')}`);

  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    if (!process.stdin.isTTY) throw new Error('Set ADMIN_PASSWORD or run from a terminal');
    password = await askHidden('New admin password: ');
    if ((await askHidden('Repeat password: ')) !== password) throw new Error('Passwords do not match');
  }
  const problem = passwordProblem(password);
  if (problem) throw new Error(`Weak password: ${problem}`);

  loadEnv();
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id FROM customers WHERE LOWER(email) = $1 FOR UPDATE', [email]);
    let id = existing.rows[0]?.id;

    if (id && !values.promote) {
      throw new Error('An account with this email exists. Re-run with --promote to take it over as admin.');
    }
    if (id) {
      await client.query(
        `UPDATE customers
         SET role = 'admin', admin_role = $2, admin_permissions = '{}', password_hash = $3, status = 'active',
             password_reset_token_hash = NULL, password_reset_expires_at = NULL, updated_at = NOW()
         WHERE id = $1`,
        [id, values.role, hash]
      );
      await client.query(
        `UPDATE user_sessions SET revoked_at = NOW(), revocation_reason = 'promoted_to_admin'
         WHERE customer_id = $1 AND revoked_at IS NULL`,
        [id]
      );
    } else {
      id = `cust-${crypto.randomUUID().slice(0, 12)}`;
      await client.query(
        `INSERT INTO customers (id, email, password_hash, first_name, last_name, status, email_verified, role, admin_role)
         VALUES ($1, $2, $3, $4, $5, 'active', true, 'admin', $6)`,
        [id, email, hash, values.first, values.last, values.role]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, target_type, target_id, outcome)
       VALUES ($1, 'cli', 'create-admin script', 'system', 'ADMIN_PROVISIONED', 'customer', $2, 'success')`,
      [`aud-${crypto.randomUUID()}`, id]
    );
    await client.query('COMMIT');
    console.log(`Administrator ready (${values.role}): ${email}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(`create-admin failed: ${err.message}`);
  process.exit(1);
});
