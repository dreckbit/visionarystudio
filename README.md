<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/daa693ca-8209-4422-bbee-398c90e5811e

## Run Locally

**Prerequisites:** Node.js, pnpm

1. Install dependencies:
   `pnpm install`
2. Set the `GEMINI_API_KEY` in [server/.env](server/.env) to your Gemini API key.
3. Run the app and the AI proxy server together:
   `pnpm dev:all`

The frontend will be available at `http://localhost:5173` and the AI proxy at `http://localhost:3001`.

If you prefer to run them in separate terminals (e.g. for debugging):
- Terminal 1 (frontend): `pnpm dev`
- Terminal 2 (WSL, AI proxy): `cd server && pnpm dev`
