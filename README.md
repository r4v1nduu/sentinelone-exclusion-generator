# SentinelOne Exclusions Generator

A client-side tool for formatting file and folder paths into a SentinelOne-compatible
JSON payload for bulk import. Paste paths, configure scope/OS/category, and download
or copy the generated `exclusions.json`. Everything runs in the browser — no backend,
no data leaves the page.

## Stack

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn](https://ui.shadcn.com) components built on [Base UI](https://base-ui.com)
- [lucide-react](https://lucide.dev) icons
- [oxlint](https://oxc.rs) for linting

## Development

```sh
npm install
npm run dev       # start the dev server
npm run build     # type-check and build for production
npm run preview   # preview the production build locally
npm run lint       # run oxlint
```

## Deployment

Pushing to `main`/`master` builds the app and deploys `dist/` to GitHub Pages via
`.github/workflows/deploy.yml`.

## Adding shadcn components

```sh
npx shadcn@latest add <component>
```
