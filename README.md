# Rooms — Video Conferencing

A full-stack, Zoom-style video conferencing app with host-to-many guest workflows. Built as a portfolio piece and potential standalone product.

## Features

- **Host controls** — create a room with an optional host and/or guest password
- **Waiting room** — guests queue up and wait to be admitted; host can admit or remove them in real time
- **Video conferencing** — multi-participant video, audio, and screen sharing powered by LiveKit
- **Screen sharing** — any participant can share their screen; layout adjusts automatically
- **Guest queue sidebar** — host sees the waiting room queue without leaving the call
- **Shareable guest link** — one click to copy and send to guests
- **Persistent rooms** — rooms stay active and can be reused across sessions

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Video | [LiveKit](https://livekit.io) (WebRTC) |
| Real-time | Socket.io |
| Backend | Node.js, Express |
| Database | SQLite via Prisma |

## Getting Started

### Prerequisites

- Node.js 18+
- A free [LiveKit Cloud](https://cloud.livekit.io) account

### 1. Clone the repo

```bash
git clone https://github.com/noahhenry/rooms-conferencing.git
cd rooms-conferencing
```

### 2. Configure the server

```bash
cd server
cp .env.example .env
```

Fill in your LiveKit credentials in `server/.env`:

```
LIVEKIT_API_KEY=your_api_key
LIVEKIT_API_SECRET=your_api_secret
LIVEKIT_URL=wss://your-project.livekit.cloud
```

### 3. Install dependencies and initialize the database

```bash
# From server/
npm install
npm run db:push

# From client/
cd ../client
npm install
```

### 4. Run locally

Open two terminals:

```bash
# Terminal 1
cd server && npm run dev

# Terminal 2
cd client && npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## App Flow

```
Host creates room → shares guest link
                              ↓
                    Guest enters name/password
                              ↓
                    Guest lands in waiting room
                              ↓
                    Host admits guest → both enter the call
```

## Deployment

- **Backend** → [Railway](https://railway.app) (set root to `server/`, add env vars)
- **Frontend** → [Vercel](https://vercel.com) (set root to `client/`, add `VITE_SERVER_URL`)

## License

MIT
