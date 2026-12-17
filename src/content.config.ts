/*
  All editable content lives in /content. This file defines which fields each
  file may contain. If a field is missing or has the wrong format, `npm run build`
  reports exactly which file and which field is wrong.
*/
import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/*
  Editors write images as plain file names, e.g. `image: ammunta.jpg`.
  Astro needs `./ammunta.jpg` to resolve a file next to the entry, so prefix it here.
*/
const image = (img: SchemaContext['image']) =>
  z
    .string()
    .trim()
    .transform((s) => (/^(\.|\/|https?:)/.test(s) ? s : `./${s}`))
    .pipe(img());

const link = z.object({ name: z.string(), url: z.string() });

/** A place on a route map, in decimal degrees (e.g. 61.05918). */
const place = z.object({
  name: z.string(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
});

/** One collection per page so every page gets its own precise field checks. */
const page = <T extends z.ZodRawShape>(folder: string, fields: (ctx: SchemaContext) => T) =>
  defineCollection({
    loader: glob({ pattern: 'index.md', base: `./content/pages/${folder}` }),
    schema: (ctx) =>
      z.object({
        title: z.string(),
        subtitle: z.string().optional(),
        image: image(ctx.image).optional(),
        ...fields(ctx),
      }),
  });

/** Folder-per-entry collections: the folder name becomes the URL. */
const folders = (base: string) =>
  glob({ pattern: '*/index.md', base, generateId: ({ entry }) => entry.split('/')[0] });

export const collections = {
  settings: defineCollection({
    loader: glob({ pattern: 'settings.yaml', base: './content' }),
    schema: z.object({
      name: z.string(),
      full_name: z.string(),
      description: z.string(),
      menu: z.array(link),
      join_button: link,
      footer: z.string(),
      links: z.array(link),
      instagram: z.string().url(),
      board_email: z.string().email(),
      secretary_email: z.string().email(),
    }),
  }),

  blog: defineCollection({
    loader: folders('./content/blog'),
    schema: (ctx) =>
      z.object({
        title: z.string(),
        date: z.coerce.date(),
        author: z.string().optional(),
        image: image(ctx.image).optional(),
        tags: z.array(z.string()).default([]),
        summary: z.string().optional(),
        draft: z.boolean().default(false),
      }),
  }),

  activities: defineCollection({
    loader: folders('./content/activities'),
    schema: (ctx) =>
      z.object({
        title: z.string(),
        order: z.number().default(99),
        image: image(ctx.image),
        summary: z.string(),
        when: z.string().optional(),
        where: z.string().optional(),
        gallery_style: z.enum(['carousel', 'patches']).default('carousel'),
        gallery: z.array(z.object({ image: image(ctx.image), caption: z.string().optional(), alt: z.string().optional() })).default([]),
        // Route map at the end of the page. The places below are read by `npm run map`, which
        // calculates the walking route into src/data/maps/<folder name>.json. The build stops
        // if the places here and that file no longer match.
        map: z
          .object({
            title: z.string().default('Näin löydät perille'),
            start: place,
            via: z.array(place).default([]),
            destination: place,
            duration: z.number().positive().default(3.2),
            marker: z.enum(['dot', 'logo']).default('dot'),
            logo: image(ctx.image).optional(),
            logo_size: z.number().positive().default(26),
          })
          .optional(),
      }),
  }),

  home: page('etusivu', (ctx) => ({
    stats: z.array(z.object({ value: z.number(), suffix: z.string().optional(), label: z.string() })).default([]),
    carousel: z.array(z.object({ image: image(ctx.image), caption: z.string().optional(), alt: z.string().optional() })).default([]),
    video: z.string().optional(),
    video_title: z.string().optional(),
  })),

  association: page('yhdistys', () => ({
    history_intro: z.string().optional(),
    history: z
      .array(z.object({ year: z.coerce.string(), text: z.string(), faded: z.boolean().default(false) }))
      .default([]),
    contact: z.array(z.string()).default([]),
  })),

  activitiesPage: page('toiminta', () => ({
    other_activities: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
  })),

  join: page('liity', () => ({
    join_link: z.string().url(),
    membership_fee: z.number(),
    rul_plus: z.number(),
    reminder: z.string(),
  })),

  members: page('jasenille', () => ({
    quick_links: z.array(link).default([]),
    // Contact card at the end of the page. The email address comes from settings.yaml (secretary_email).
    contact: z.object({ title: z.string(), text: z.string() }).optional(),
  })),

  board: page('hallitus', () => {
    const person = z.object({ name: z.string(), role: z.string() });
    return {
      board: z.array(person.extend({ leader: z.boolean().default(false) })),
      sections_title: z.string().default('Toimihenkilöt'),
      sections: z
        .array(
          z.object({
            name: z.string(),
            lead: person.optional(),
            roles: z.array(person).default([]),
            group: z.object({ title: z.string(), names: z.array(z.string()) }).optional(),
          }),
        )
        .default([]),
    };
  }),

  blogPage: page('blogi', () => ({})),

  privacy: page('tietosuoja', () => ({
    youtube_settings: z.boolean().default(true),
  })),
};
