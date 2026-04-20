# Project Context — Rooms Conferencing

## What this is
A full-stack Zoom-style video conferencing app built as a portfolio piece with potential to become a standalone product. Host-to-many-guest workflow with a waiting room, admit/remove controls, and real-time video/audio/screen sharing.

## GitHub
https://github.com/noahhenry/rooms-conferencing

## Local path
/Users/noahhenry/Documents/rooms/

## Tech stack
- **Frontend**: React 18 + Vite + Tailwind CSS — deployed on Vercel
- **Backend**: Node.js + Express + Socket.io — deployed on Render (free tier)
- **Video**: LiveKit Cloud (WebRTC) — free tier
- **Database**: SQLite via Prisma (ephemeral on Render, fine for demo)
- **Auth**: bcryptjs password hashing, no user accounts needed

## Project structure
```
rooms/
├── client/                        # React app (Vercel)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx           # Create room / join by code
│   │   │   ├── HostRoom.jsx       # Host lobby + guest queue + start call
│   │   │   ├── GuestJoin.jsx      # Guest name/password entry
│   │   │   ├── GuestWaiting.jsx   # Animated waiting room
│   │   │   └── Conference.jsx     # LiveKit video room (host + guests)
│   │   ├── components/
│   │   │   └── GuestQueue.jsx     # Admit/remove guest list (used in HostRoom + Conference)
│   │   ├── hooks/
│   │   │   └── useSocket.js       # Singleton socket.io client
│   │   └── lib/
│   │       └── api.js             # Fetch wrappers for server API
│   └── vercel.json                # SPA rewrite rule (required for React Router)
├── server/                        # Express server (Render)
│   ├── src/
│   │   ├── index.js               # Entry point, wires up Express + Socket.io
│   │   ├── routes/
│   │   │   ├── rooms.js           # POST /api/rooms, GET /api/rooms/:code, verify-host
│   │   │   └── livekit.js         # POST /api/livekit/token
│   │   ├── services/
│   │   │   ├── roomService.js     # generateLinkCode()
│   │   │   └── livekitService.js  # generateLiveKitToken()
│   │   └── socket/
│   │       └── handlers.js        # All socket events: guest queue, admit, remove, disconnect
│   └── prisma/
│       └── schema.prisma          # Room + RoomGuest models (SQLite)
├── .gitignore
├── README.md
├── SETUP.md                       # Local dev + deployment guide
└── CONTEXT.md                     # This file
```

## App flow
1. Host goes to `/` → creates room → lands on `/room/:code/host`
2. Host copies guest link → shares it
3. Guest opens link → `/room/:code/join` → enters name/password
4. Guest lands on `/room/:code/waiting` — socket waits for `guest:admitted` event
5. Host clicks Admit on `/room/:code/host` → socket fires `guest:admitted`
6. Both navigate to `/conference/:code` with `{ name, isHost }` in router state
7. Conference page fetches a LiveKit JWT token → connects to LiveKit room
8. Host has a collapsible guest queue sidebar during the call

## Socket events
| Client → Server | Purpose |
|---|---|
| `host:join-room` | Host subscribes to room channel |
| `host:get-queue` | Fetch current waiting guests |
| `host:admit-guest` | Admit a guest by ID |
| `host:remove-guest` | Remove a guest by ID |
| `guest:request-join` | Guest joins waiting queue (validates password) |

| Server → Client | Purpose |
|---|---|
| `queue:update` | Updated guest list → sent to host |
| `guest:joined-waiting` | Confirms guest is in queue |
| `guest:admitted` | Triggers guest redirect to conference |
| `guest:removed` | Triggers guest removed UI |
| `error` | e.g. wrong password, room not found |

## Deployment
- **Frontend**: Vercel — https://rooms-conferencing.vercel.app
- **Backend**: Render (free Web Service) — auto-deploys on push to main
- **Env vars on Render**: `PORT`, `CLIENT_URL`, `DATABASE_URL=file:./dev.db`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `LIVEKIT_URL`
- **Env vars on Vercel**: `VITE_SERVER_URL=https://<render-url>.onrender.com`

## Known limitations / next steps
- SQLite is ephemeral on Render free tier (rooms lost on redeploy) — upgrade to Supabase Postgres when ready to productize
- Render free tier cold starts (~30-60s after inactivity) — acceptable for portfolio
- No user accounts — rooms are identified by link code only
- No recording support yet
