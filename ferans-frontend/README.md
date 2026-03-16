# Nuxt Minimal Starter

Look at the [Nuxt documentation](https://nuxt.com/docs/getting-started/introduction) to learn more.

## Setup

Make sure to install dependencies:

```bash
# npm
npm install

# pnpm
pnpm install

# yarn
yarn install

# bun
bun install
```

## Ferans Environment Profiles

This frontend supports profile templates for each environment:

- `.env.development.example`
- `.env.staging.example`
- `.env.production.example`

Use one profile as `.env` before running:

```bash
# Local development
cp .env.development.example .env

# Staging
cp .env.staging.example .env

# Production
cp .env.production.example .env
```

PowerShell equivalent:

```powershell
# Local development
Copy-Item .env.development.example .env

# Staging
Copy-Item .env.staging.example .env

# Production
Copy-Item .env.production.example .env
```

Then verify `NUXT_PUBLIC_API_BASE` in `.env` points to the correct backend URL.

## Development Server

Start the development server on `http://localhost:3000`:

```bash
# npm
npm run dev

# pnpm
pnpm dev

# yarn
yarn dev

# bun
bun run dev
```

## Production

Build the application for production:

```bash
# npm
npm run build

# pnpm
pnpm build

# yarn
yarn build

# bun
bun run build
```

Locally preview production build:

```bash
# npm
npm run preview

# pnpm
pnpm preview

# yarn
yarn preview

# bun
bun run preview
```

Check out the [deployment documentation](https://nuxt.com/docs/getting-started/deployment) for more information.
