// Google Calendar: read availability + write approved bookings.
// Availability works with either CALENDAR_ICS_URL (private iCal address) or OAuth.
// Write-back needs OAuth (GOOGLE_CLIENT_ID/SECRET/REFRESH_TOKEN + GOOGLE_CALENDAR_ID).
export async function getAccessToken(env) {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REFRESH_TOKEN) return null;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!r.ok) throw new Error('google_token_failed');
  return (await r.json()).access_token;
}

function icsDate(v) {
  const m = String(v).match(/(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

// Which calendar events count as house reservations (owner tags them in the event).
export const RESERVATION_TAGS = ['entirehouse', '1room', '2rooms', 'airbnb', 'hx', 'friends', 'family'];
export function isReservation(tags) {
  return (tags || []).some((t) => RESERVATION_TAGS.includes(String(t).replace(/^#/, '').toLowerCase()));
}

// Busy ranges for availability = only tagged reservations. [{start, end (exclusive)}]
export async function fetchCalendarBusy(env) {
  const events = await fetchCalendarEvents(env);
  return events.filter((e) => isReservation(e.tags)).map((e) => ({ start: e.start, end: e.end }));
}

function unfoldICS(text) { return String(text).replace(/\r?\n[ \t]/g, ''); }
function icsUnescape(s) { return String(s).replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim(); }
function extractTags(text) { return String(text).match(/#[A-Za-z0-9_]+/g) || []; }

// Reads one iCal feed. extraTags are added to every event of that feed.
async function fetchICS(url, extraTags = []) {
  const out = [];
  const r = await fetch(url, { cf: { cacheTtlByStatus: { '200-299': 900, '300-599': 0 }, cacheEverything: true } });
  if (!r.ok) throw new Error('ics_failed');
  const text = unfoldICS(await r.text());
  if (!text.includes('BEGIN:VCALENDAR')) throw new Error('ics_invalid');
  for (const ev of text.split('BEGIN:VEVENT').slice(1)) {
    const s = ev.match(/DTSTART[^:\r\n]*:([0-9TZ]+)/);
    const e = ev.match(/DTEND[^:\r\n]*:([0-9TZ]+)/);
    const sm = ev.match(/(?:^|\r?\n)SUMMARY[^:\r\n]*:([^\r\n]*)/);
    const ds = ev.match(/(?:^|\r?\n)DESCRIPTION[^:\r\n]*:([^\r\n]*)/);
    const start = s && icsDate(s[1]);
    if (!start) continue;
    const summary = sm ? icsUnescape(sm[1]) : '';
    const description = ds ? icsUnescape(ds[1]) : '';
    out.push({ start, end: (e && icsDate(e[1])) || start, summary, tags: [...extractTags(summary + ' ' + description), ...extraTags] });
  }
  return out;
}

// Airbnb's own export: everything in it (stays and blocked nights) makes the apartment unavailable.
export const fetchAirbnbEvents = (env) => (env.AIRBNB_ICS_URL ? fetchICS(env.AIRBNB_ICS_URL, ['#AirBNB']) : Promise.resolve([]));

// Returns [{start, end, summary, tags}] from the owner's calendar and Airbnb.
// One source failing does not hide the other.
export async function fetchCalendarEvents(env) {
  const r = await Promise.allSettled([fetchOwnerEvents(env), fetchAirbnbEvents(env)]);
  return r.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
}

// The owner's Google Calendar (needs full-details ICS sharing or OAuth). Throws if it cannot be read.
export async function fetchOwnerEvents(env) {
  if (env.CALENDAR_ICS_URL) return fetchICS(env.CALENDAR_ICS_URL);
  const out = [];
  if (!env.GOOGLE_CALENDAR_ID) return out;
  const token = await getAccessToken(env);
  if (!token) throw new Error('google_not_configured');
  const timeMin = new Date(Date.now() - 864e5).toISOString();
  const timeMax = new Date(Date.now() + 864e5 * 400).toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(env.GOOGLE_CALENDAR_ID)}/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${timeMin}&timeMax=${timeMax}`;
  const r = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error('google_failed');
  const j = await r.json();
  for (const it of j.items || []) {
    const start = (it.start && (it.start.date || (it.start.dateTime || '').slice(0, 10))) || null;
    const end = (it.end && (it.end.date || (it.end.dateTime || '').slice(0, 10))) || start;
    const summary = it.summary || '';
    if (start) out.push({ start, end: end || start, summary, tags: extractTags(summary + ' ' + (it.description || '')) });
  }
  return out;
}

export async function insertBooking(env, b) {
  const token = await getAccessToken(env).catch(() => null);
  if (!token || !env.GOOGLE_CALENDAR_ID) return { written: false, reason: 'google_not_configured' };
  const body = {
    summary: `Friend stay — ${b.name}`,
    description: `Booked via the Friends page. ${b.rooms} bedroom(s). Guest: ${b.name} <${b.email}>.`,
    start: { date: b.checkin },
    end: { date: b.checkout },
  };
  const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(env.GOOGLE_CALENDAR_ID)}/events`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) return { written: false, reason: 'insert_failed' };
  const j = await r.json();
  return { written: true, id: j.id };
}
