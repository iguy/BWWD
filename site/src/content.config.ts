import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Every post pulled from WordPress: ../migration/<section>/<slug>.md
const articles = defineCollection({
  loader: glob({ pattern: '*/*.md', base: '../migration' }),
  schema: z.object({
    title: z.string(),
    slug: z.string(),
    oldUrl: z.string(),
    oldPath: z.string(),
    pubDate: z.string(),
    updated: z.string().optional(),
    revised: z.string().optional(),
    listTitle: z.string().optional(), // label used in series lists and shelves when the SEO title differs
    book: z.string().optional(), // the book's own title, for its shelf spine
    author: z.string().optional(), // the book's author, shown small on its shelf spine // a real rewrite (YYYY-MM), shown in the byline as "Updated Month Year"
    band: z.string().optional(), // music posts: the artist the page is about (MusicGroup schema)
    bandGenres: z.array(z.string()).optional(),
    bandFrom: z.string().optional(),
    bandMembers: z.array(z.string()).optional(),
    bandSameAs: z.array(z.string()).optional(),
    playlist: z.string().optional(), // Spotify playlist URL embedded on the page (MusicPlaylist schema)
    playlistName: z.string().optional(),
    playlistTracks: z.number().optional(),
    description: z.string().default(''),
    cover: z.string().default(''),
    coverAlt: z.string().default(''),
    categories: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    wpId: z.number(),
    status: z.string().default('pulled'),
    audio: z.string().optional(), // audio deep-dive file URL (AudioObject schema + player band)
    audioTitle: z.string().optional(),
    audioDuration: z.string().optional(), // ISO 8601, e.g. PT14M30S
    youtube: z.string().optional(), // YouTube video ID (VideoObject schema + embed)
    youtubeTitle: z.string().optional(),
    youtubeDate: z.string().optional(), // upload date YYYY-MM-DD
    customHero: z.boolean().optional(), // the body supplies its own <header class="hero ..."> for the masthead
  }),
});

export const collections = { articles };
