# Rooms — Setup Guide

## 1. Get a LiveKit Cloud account (free)

1. Go to https://cloud.livekit.io and sign up
2. Create a new project
3. Copy your **API Key**, **API Secret**, and **WebSocket URL** (starts with `wss://`)

## 2. Configure the server

Edit `server/.env`:

```
PORT=3001
CLIENT_URL=http://localhost:5173
DATABASE_URL="file:./dev.db"

LIVEKIT_API_KEY=<your key>
LIVEKIT_API_SECRET=<your secret>
LIVEKIT_URL=wss://<your-project>.livekit.cloud
```

## 3. Run locally

Open two terminal windows from the `rooms/` directory:

**Terminal 1 — server:**
```bash
cd server && npm run dev
```

**Terminal 2 — client:**
```bash
cd client && npm run dev
```

Open http://localhost:5173

## 4. Test the flow

1. Go to `/` → Create a room → you land on the Host Room page
2. Copy the Guest Link (top right)
3. Open it in a second browser tab or incognito window
4. Enter a name → you land in the Waiting Room
5. Back on the Host page → click Admit
6. Both windows should now be in the video conference

## Deploying to production

### Backend → Railway
1. Create a new project at railway.app
2. Connect your GitHub repo
3. Set `server/` as the root directory
4. Add env vars from `server/.env`
5. Railway gives you a public URL — copy it

### Frontend → Vercel
1. Import repo at vercel.com
2. Set root directory to `client/`
3. Add env var: `VITE_SERVER_URL=https://rooms-conferencing.onrender.com`
4. Deploy

Update `server/.env` `CLIENT_URL` to your Vercel URL and redeploy the server.
