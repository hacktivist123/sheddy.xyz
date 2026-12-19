# sheddy.xyz

The portfolio runs on Astro and deploys to Vercel. The tests use native TypeScript support in Node.js. They were checked with Node.js 26.14.0. Run `yarn install` and `yarn dev` for local development. Run `yarn typecheck`, `yarn build` and `yarn test` before release.

## Where code lives

Keep each feature under `src/components/<feature>/`. When a component has several files, keep its markup, styles and behaviour in the same folder. A standalone component can stay in one Astro file.

```text
src/
  pages/                 Routes, page metadata and composition
  layouts/               Shared page structure
  components/
    shared/              Masthead, theme, footer and reusable components
    home/
      Hero/
        Hero.astro
        hero.css
        hero.ts
        CameraRoll/
      SelectedWork/
    blog/
      Archive/
      ArticleReader/
      Figures/
  content/blog/          MDX articles
  data/                  Portfolio content and datasets
  lib/                   Shared logic
  styles/                Global styles and design tokens
  prototypes/            Experiments and the previous layout
```

Use relative imports inside a component and `@/` for shared code under `src/`. Write new scripts in TypeScript.

Files in `public/` ship at their original URLs. Keep local design research in `taste/`, which Git and Vercel ignore.

## Postcard delivery

The shared footer posts to `/api/contact`. Set these server-side variables in Vercel for each environment that can send mail.

- `RESEND_API_KEY` is a Resend key with permission to send email.
- `CONTACT_FROM` is a sender address on a domain verified in Resend.
- `CONTACT_TO` is the private inbox for postcards. Use a separate test inbox for previews.

Deploy after setting the variables. The visitor’s address goes in Reply-To. The form shows a receipt when Resend accepts the message. Check the destination inbox and the reply address before release.

Run `node --test tests/contact.test.ts` to test without sending mail. Use `npm run dev` to run the same handler as Vercel. The static `npm run preview` server only serves built files. With credentials in `.env`, submitting a valid postcard sends a real email. Without credentials, the function returns 503 and the draft stays open.

## Shared Notes on the simulated Mac

Open Uses, select the MacBook, then open Notes. Only **For the next person** posts to the guestbook. The normal New Note action creates a temporary local draft.

Development runs PostgreSQL locally with PGlite in `.astro/guestbook-pg`. Set `NOTES_DEV_DIR` to a different directory for isolated testing. The dev server never connects to the live guestbook.

1. Create a Supabase project with the Data API enabled. Run [the guestbook migration](supabase/migrations/20261219000000_guestbook.sql) in the Supabase SQL Editor.
2. In Vercel, set `SUPABASE_URL` to the project URL and `SUPABASE_SECRET_KEY` to a server secret key (`sb_secret_...`). Mark the key sensitive. Use a separate project for previews.
3. Deploy the guestbook and open `/api/notes`. A new database returns `{"notes":[],"more":false}`. Missing credentials or a failed database request return 503.

Messages appear immediately. To hide a note, find its ID in the Supabase SQL Editor and replace 42 below. Set hidden to false to restore it.

```sql
SELECT id, name, message, hidden FROM guest_notes ORDER BY id DESC LIMIT 50;
UPDATE guest_notes SET hidden = true WHERE id = 42;
```

The API accepts one submission per minute per network address. It stores a keyed hash in a separate table and removes expired hashes on the next submission. It never includes those hashes in the public response.
