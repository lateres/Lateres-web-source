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

/** Red call-to-action band at the end of a page. */
const cta = z.object({ title: z.string(), text: z.string().optional(), button: link.optional() });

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
        // Small label above the page title. Leave out to show none.
        eyebrow: z.string().optional(),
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
      instagram_button: z.string(),
      board_email: z.string().email(),
      secretary_email: z.string().email(),
      brand_text: z.string(),
      footer_links_title: z.string(),
      footer_contact_title: z.string(),
      youtube: z.object({ notice: z.string(), button: z.string(), privacy_link: z.string() }),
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
        // Replaces the texts of the join band set in pages/toiminta/index.md. `false` hides the band.
        cta: z.union([z.literal(false), cta.partial()]).optional(),
        // Route map after the text. The places below are read by `npm run map`, which
        // calculates the walking route into src/data/maps/<folder name>.json. The build stops
        // if the places here and that file no longer match.
        map: z
          .object({
            eyebrow: z.string().optional(),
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
    hero_buttons: z.array(link).default([]),
    about_eyebrow: z.string().optional(),
    activities_section: z.object({
      eyebrow: z.string().optional(),
      title: z.string(),
      all_link: z.string().optional(),
    }),
    cta: cta.optional(),
  })),

  association: page('yhdistys', () => ({
    history_eyebrow: z.string().optional(),
    history_title: z.string().default('Vuodesta'),
    history_intro: z.string().optional(),
    history: z
      .array(z.object({ year: z.coerce.string(), text: z.string(), faded: z.boolean().default(false) }))
      .default([]),
    contact: z.array(z.string()).default([]),
    contact_eyebrow: z.string().optional(),
  })),

  activitiesPage: page('toiminta', () => ({
    other_activities_eyebrow: z.string().optional(),
    other_activities_title: z.string().optional(),
    other_activities: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
    // Also the default band for the individual activity pages
    cta: cta.optional(),
  })),

  join: page('liity', () => ({
    join_link: z.string().url(),
    membership_fee: z.number(),
    rul_plus: z.number(),
    reminder: z.string(),
    price_box: z.object({
      fee_label: z.string(),
      fee_note: z.string(),
      rul_plus_label: z.string(),
      rul_plus_note: z.string(),
      reminder_label: z.string(),
      button: z.string(),
    }),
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
      sections_eyebrow: z.string().optional(),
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
    // YouTube consent box beside the text (at the end of the page on narrow screens). Leave out to hide the box.
    youtube_consent: z
      .object({
        title: z.string(),
        granted: z.string(),
        denied: z.string(),
        withdraw_button: z.string(),
        allow_button: z.string(),
        no_javascript: z.string(),
      })
      .optional(),
  })),

  notFound: page('404', () => ({
    heading: z.string(),
    text: z.string(),
    button: link,
  })),
};
