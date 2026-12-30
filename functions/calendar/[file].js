// GET /calendar/<key>.ics: the address to give Airbnb. Shown on /friends/admin.
import { feedKey, buildFeed } from '../lib/feed.js';

export async function onRequestGet({ params, env }) {
  const key = await feedKey(env);
  if (!key || params.file !== key + '.ics') return new Response('Not found', { status: 404 });
  try {
    return new Response(await buildFeed(env), {
      headers: { 'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
    });
  } catch {
    return new Response('Calendar temporarily unavailable', { status: 503 });
  }
}
