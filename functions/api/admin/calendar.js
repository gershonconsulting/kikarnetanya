import { json, currentUser, isAdmin } from '../../lib/util.js';
import { fetchOwnerEvents, fetchAirbnbEvents, isReservation } from '../../lib/google.js';
import { feedKey } from '../../lib/feed.js';
import { SITE_URL } from '../../lib/site.js';

const nights = (e) => Math.round((new Date(e.end + 'T00:00:00Z') - new Date(e.start + 'T00:00:00Z')) / 864e5);

// Admin-only: reservations (tagged, block availability) + untagged multi-night stays to review.
export async function onRequestGet({ request, env }) {
  const u = await currentUser(request, env);
  if (!isAdmin(u, env)) return json({ error: 'forbidden' }, 403);
  const [own, airbnb] = await Promise.allSettled([fetchOwnerEvents(env), fetchAirbnbEvents(env)]);
  let events = [own, airbnb].flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
  const state = (set, x) => (!set ? 'not connected' : x.status === 'fulfilled' ? 'connected' : 'cannot be read');
  const sources = {
    calendar: state(env.CALENDAR_ICS_URL || env.GOOGLE_CALENDAR_ID, own),
    airbnb: state(env.AIRBNB_ICS_URL, airbnb),
  };
  const feed_url = `${SITE_URL(env, request)}/calendar/${await feedKey(env, true)}.ics`;
  const today = new Date().toISOString().slice(0, 10);
  events = events
    .filter((e) => (e.end || e.start) > today)
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const reservations = events.filter((e) => isReservation(e.tags));
  const untagged = events.filter((e) => !isReservation(e.tags) && nights(e) >= 2);
  return json({ reservations, untagged, sources, feed_url });
}
