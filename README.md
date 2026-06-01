# Mongo Mastery

Master every MongoDB operator, aggregation expression, and architectural pattern — through an interactive, visual course.

**Live:** https://varadasaidattavishnu.github.io/mongo-mastery/

## Features

- **2 full courses** — MongoDB Query Language (18 modules, 123 lessons) and MongoDB at Scale (6 modules, 55 lessons)
- **In-browser Mongo shell** with a working query engine over realistic sample collections (`users`, `products`, `orders`, `logs`)
- **Interactive visualizers** — aggregation pipeline builder, B-tree index scan vs. collection scan, and a scale simulator
- Progress tracking, bookmarks, and a syntax-highlighted editor

## Tech

React 18 · Vite · Tailwind CSS · Framer Motion · Zustand · Monaco Editor

## Local development

```bash
npm install
npm run dev      # http://localhost:3002
npm run build    # production build to dist/
```

## Deployment

Pushing to `main` triggers a GitHub Actions workflow that builds the app and publishes `dist/` to GitHub Pages.
