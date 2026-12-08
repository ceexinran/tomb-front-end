# A Little Space to Let Go

A Little Space to Let Go is a small, illustrated memorial garden for remembering people, places, or moments and giving them a gentle goodbye. Visitors can explore three landscapes and leave flowers or notes for a memory. The interface uses soft, pastel-inspired artwork and paper textures to make the experience feel quiet and personal.

This is a course project and work in progress, built with React, TypeScript, Vite, and Supabase.

## What you can do

- Explore memorials in **By the Sea**, **Among the Hills**, and **The Garden** without signing in.
- Create an account or sign in with an email and password. Choose a preset avatar or upload a PNG or JPEG image.
- Create a memorial with a name, epitaph, optional description, and optional photo. Choose whether to show your name or post anonymously.
- While signed in, leave a note, leave a flower, or gently clean a memorial. You can also interact with your own memorials.
- Open **My memorials** to see your creations and delete your own memorials. Publicly signed memorials link to their creator's public profile; anonymous memorials do not show the creator's identity.

## Requirements

- [Node.js](https://nodejs.org/) **20.19 or newer**, or **22.12 or newer**. Node.js 22 LTS is a good choice.
- npm (included with Node.js).
- An internet connection to reach Supabase.

## Run locally

1. Download or clone this repository, then open a terminal in the project folder.
2. Install dependencies:

   ```sh
   npm install
   ```

3. Create a file named `.env.local` in the project root (the same folder as `package.json`). For the shared course demo, paste in:

   ```env
   VITE_SUPABASE_URL=https://bnhhricrmidakodkrohn.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_T0KhFFsvv6x-jdNeHgaDMw_2oVSfcxH
   ```

   These are the project's **public client URL and publishable key**. They are intended for browser use; database and storage permissions determine what visitors can access. Never put a Supabase `service_role` key, secret key, database password, or other private credentials in a `VITE_` variable or commit them to the repository.

4. Start the development server:

   ```sh
   npm run dev
   ```

5. Open the local address printed in the terminal, usually [http://localhost:5173/](http://localhost:5173/). Press **Ctrl+C** in the terminal to stop the server.

If you change `.env.local` while the server is running, restart it. Without these variables, the interface can load but memorial and account data cannot connect to Supabase.

## Try the app

1. Choose one of the three landscapes and browse the memorials.
2. Select **you're invited** to register or sign in. Depending on the Supabase project's email settings, a new account may need email confirmation before it can sign in.
3. Choose an open place to create a memorial. After placing it, select the stone to leave a note, leave a flower, or clean it. A flower can be left once per account per memorial per day, using the app's New York time zone.
4. Open the envelope next to a memorial to read its notes. Open your avatar or **My memorials** to view your own memorials.

The demo connects to a **shared** Supabase project: actions create or delete real shared demo data. Please use fictional names and content and avoid uploading sensitive or personal photos. Signed-out visitors can browse; creating and interacting require an account. Photos and uploaded avatars are stored in public buckets and can be viewed through their URLs. Anonymous posting hides the public author name; it does not make content private.

## Supabase setup

The demo credentials above connect to the existing project. To point the app at another project, replace both values in `.env.local` with that project's URL and publishable key. The backend uses Supabase Auth, Postgres, and the `Photo` and `Avatar` storage buckets. The SQL files in `supabase/migrations/` document the app's database functions and access policies; they assume that the original `Tomb`, `Cemetery`, `Flower`, and `Sticker_note` tables and storage buckets already exist. They are **not yet a complete, tested setup for a brand-new empty Supabase project**.

## Other commands

```sh
npm run lint      # Check the code with ESLint
npm run build     # Type-check and create a production build in dist/
npm run preview   # Preview an existing production build locally
```

## Current limitations

- Password recovery is not implemented.
- The mobile layout works for basic browsing and interaction, but still needs refinement and broader device testing.
- Background photo cleanup is not enabled yet. The app attempts to clean up deleted memorial photos when the owner is active, so an interrupted cleanup may be delayed.
- This is a prototype, not a production-ready service; security, accessibility, error handling, and cross-browser testing need further work.
