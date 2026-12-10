// Podcast episodes for the home page. The list comes from the snapshot in
// data/podcast.json; episode numbers come from the Transistor feed's
// <itunes:episode> tag (matched by audio URL), so they always match Transistor.
// If the feed can't be read at build time, the snapshot numbers are used.
import podcast from '../data/podcast.json';

export const FEED_URL = 'https://feeds.transistor.fm/better-world-with-design';

export const LISTEN_LINKS = [
  { name: 'Apple Podcasts', url: 'https://podcasts.apple.com/podcast/better-world-with-design/id1820522540' },
  { name: 'Spotify', url: 'https://open.spotify.com/show/4gzrOdC8LxmIBguCzoLjwM' },
  { name: 'Amazon Music', url: 'https://music.amazon.com/podcasts/e1b500e8-e1bc-44ac-bf5a-780b0c828b08' },
  { name: 'Pocket Casts', url: 'https://pca.st/0gu6b9p9' },
  { name: 'RSS', url: FEED_URL },
];

export async function getEpisodes() {
  const numbers = new Map<string, number>();
  try {
    const res = await fetch(FEED_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    for (const item of (await res.text()).split('<item>').slice(1)) {
      const audio = item.match(/<enclosure[^>]*\surl="([^"]+)"/)?.[1];
      const n = item.match(/<itunes:episode>\s*(\d+)\s*<\/itunes:episode>/)?.[1];
      if (audio && n) numbers.set(audio.split('?')[0], Number(n));
    }
  } catch (e) {
    console.warn('Could not read the podcast feed; using snapshot episode numbers.', e);
  }
  return podcast.episodes.map((e) => ({ ...e, n: numbers.get(e.audio.split('?')[0]) ?? e.n }));
}
