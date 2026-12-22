# PrintEase

A mobile-first print-ordering frontend built with React, TypeScript, and Vite.

## Current status

This repository contains the **frontend demo only**. It does not upload files to a server, accept payments, verify UPI transactions, or create real shop orders. Do not use the current interface as a live payment or document-submission system until the backend and payment-verification flow are implemented.

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

## GitHub Pages deployment

The workflow in `.github/workflows/deploy.yml` builds and deploys the site using GitHub Pages Actions. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.

## Pricing assumptions in this demo

- Black & white: ₹2 per printed side
- Colour: ₹10 per printed side
- Glossy: ₹20 per side (provisional; confirm with the shop)
- Lamination: ₹20
- Spiral binding: ₹25

The estimate treats the entered page count as the number of printed document sides. Duplex printing changes how sheets are used, not the number of document sides charged. Confirm the shop's actual billing policy and finishing charges before going live.
