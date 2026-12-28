# Homelabber.info

The source code for [Homelabber.info](https://homelabber.info) — a curated
directory of homelab resources (applications, operating systems, hardware,
communities, podcasts and video channels) with in-depth buying guides and
head-to-head comparisons.

Features:

- Resource directory organized by category, with an "Awesome Homelab" list
- Guides stored in PostgreSQL and rendered with per-page SEO (canonical,
  Open Graph, JSON-LD), a dynamic `/sitemap.xml` and an RSS feed at `/feed.xml`
- Homepage groups all guides by topic (`shared/guide-topics.ts`), with a
  searchable guides index and site-wide header search
- A full Simplified Chinese (`/zh`) version of the site, plus `llms.txt` and
  AI-crawler-friendly `robots.txt` in `client/public`
- A featured guide on the homepage that rotates automatically every 3 days
- Built-in page-view analytics and a small admin area for managing guides

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS, shadcn/ui, wouter, TanStack Query
- **Backend:** Node.js, Express, TypeScript
- **Database:** PostgreSQL with Drizzle ORM

## Requirements

- Node.js 20 or newer
- A PostgreSQL database (local or hosted)

## Getting started

1. Clone this repository and install dependencies:

   ```sh
   git clone https://github.com/joelpfy160-collab/homelabber.git
   cd homelabber
   npm install
   ```

2. Create your environment file and set your database connection string:

   ```sh
   cp .env.example .env
   # edit .env and set DATABASE_URL
   ```

3. Push the database schema:

   ```sh
   npm run db:push
   ```

   On first start the server also creates any remaining tables it needs and
   seeds the database with the starter guides and resources.

4. Run it:

   ```sh
   # development
   npm run dev

   # production
   npm run build
   npm run start
   ```

   The site is served at `http://localhost:5000` by default.

## Admin account

Set `ADMIN_INITIAL_PASSWORD` in your `.env` before the first run to have an
`admin` account created with that password. If the variable is unset, no admin
account is created, and an existing admin's password is never reset by the
server.

## License

MIT — see [LICENSE](LICENSE).
