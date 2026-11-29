// Story titles by path, for the Viewers' favourites gallery.
import { getCollection } from 'astro:content';
import { storyPath } from '../lib/stories';

export async function GET() {
  const stories = await getCollection('photography');
  const map = Object.fromEntries(stories.map((s) => [storyPath(s), s.data.title]));
  return new Response(JSON.stringify(map), { headers: { 'content-type': 'application/json' } });
}
