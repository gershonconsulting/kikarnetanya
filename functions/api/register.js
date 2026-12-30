import { json, bad, hashPassword, escapeHtml } from '../lib/util.js';
import { SITE_URL } from '../lib/site.js';
import { sendEmail } from '../lib/email.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return bad('Invalid request'); }
  const name = (b.name || '').trim();
  const email = (b.email || '').trim().toLowerCase();
  const password = b.password || '';
  if (!name || !email || !password) return bad('Name, email and password are required');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad('Enter a valid email address');
  if (password.length < 8) return bad('Password must be at least 8 characters');

  const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
  if (existing) return bad('An account with that email already exists');

  const ph = await hashPassword(password);
  // Emails are not verified here, so nobody becomes admin by registering: the flag is set in the database.
  const status = 'pending';
  await env.DB.prepare('INSERT INTO users (name, email, password_hash, status, is_admin, created_at) VALUES (?,?,?,?,?,?)')
    .bind(name, email, ph, status, 0, Date.now()).run();

  const admin = (env.ADMIN_EMAIL || '').split(',')[0].trim();
  if (admin) {
    await sendEmail(env, admin, 'New friend registration — Kikar Netanya',
      `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}) requested access to the Friends booking page.</p>
       <p>Approve or deny here: <a href="${SITE_URL(env, request)}/friends/admin">Open the admin page</a></p>`);
  }
  return json({ ok: true, status });
}
