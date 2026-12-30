// Outgoing calendar feed for Airbnb: nights taken outside Airbnb. Dates only, no names.
import { newToken } from './util.js';
import { fetchOwnerEvents, isReservation } from './google.js';

// The feed address holds a random key, created once and kept in D1 (never in the code).
export async function feedKey(env, create = false) {
  if (create) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
    await env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('feed_key', ?)").bind(newToken()).run();
  }
  try {
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'feed_key'").first();
    return row ? row.value : null;
  } catch { return null; }
}

const isAirbnb = (e) => (e.tags || []).some((t) => t.toLowerCase() === '#airbnb');
const day = (s) => s.replace(/-/g, '');
const plusOne = (s) => new Date(Date.parse(s + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10);

// Throws if a source cannot be read: a partial feed would make Airbnb reopen taken nights.
export async function buildFeed(env) {
  const own = (await fetchOwnerEvents(env)).filter((e) => isReservation(e.tags) && !isAirbnb(e));
  const { results } = await env.DB.prepare("SELECT checkin AS start, checkout AS end FROM bookings WHERE status = 'approved'").all();
  const today = new Date().toISOString().slice(0, 10);
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const seen = new Set();
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kikar Netanya//Availability//EN', 'CALSCALE:GREGORIAN'];
  for (const r of [...own, ...(results || [])]) {
    const end = r.end > r.start ? r.end : plusOne(r.start);
    const id = day(r.start) + '-' + day(end);
    if (end <= today || seen.has(id)) continue;
    seen.add(id);
    lines.push('BEGIN:VEVENT', `UID:${id}@kikarnetanya.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day(r.start)}`, `DTEND;VALUE=DATE:${day(end)}`, 'SUMMARY:Not available', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
