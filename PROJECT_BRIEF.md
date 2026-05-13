# Rooms — Project Brief

## What it is
A full-stack, Zoom-style video conferencing app with a host-to-many-guest workflow. Built as a portfolio piece with real production potential. Hosts create rooms, share a guest link, and manage who gets in — all in real time.

Live: https://rooms-conferencing.vercel.app
Repo: https://github.com/noahhenry/rooms-conferencing

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Video/Audio | LiveKit Cloud (WebRTC) |
| Real-time signaling | Socket.io |
| Backend | Node.js, Express |
| Database | SQLite via Prisma |
| Deployment | Vercel (client) + Render (server) |

---

## Features

**Host**
- Create a room with optional host password and/or guest password
- Copy and share a guest invite link
- Manage a waiting room — admit or remove guests in real time
- Kick participants mid-call
- See active in-call participants in a collapsible sidebar
- Screen sharing with automatic presenter-mode layout

**Guest**
- Join by room code + optional password
- Animated waiting room — held until host admits them
- Notified if removed from the waiting room

**In-call (both)**
- Multi-participant video and audio
- Screen sharing with auto-pin focus layout
- Real-time chat panel (sidebar, not overlay) with unread message badge
- "Waiting for host" overlay if host hasn't joined yet
- Session complete screen on leave or room end
- Kicked screen if removed by host

---

## App Flow

```
Host creates room → shares guest link
                          ↓
                Guest enters name / password
                          ↓
                 Guest lands in waiting room
                          ↓
              Host admits guest → both enter the call
                          ↓
                Host ends session → session complete screen
```

---

## Architecture

```
rooms/
├── client/                     # React SPA (Vercel)
│   └── src/
│       ├── pages/
│       │   ├── Home.jsx            Create room / join by code
│       │   ├── HostRoom.jsx        Host lobby + waiting room
│       │   ├── GuestJoin.jsx       Guest name/password entry
│       │   ├── GuestWaiting.jsx    Animated hold page
│       │   └── Conference.jsx      Live call + host sidebar
│       └── components/
│           ├── ConferenceLayout.jsx  Video layout, chat, controls
│           ├── RoomChat.jsx          Chat panel
│           └── GuestQueue.jsx        Admit/remove UI
│
└── server/                     # Express + Socket.io (Render)
    └── src/
        ├── routes/
        │   ├── rooms.js            REST: create, lookup, verify password
        │   └── livekit.js          REST: issue LiveKit JWT tokens
        ├── services/
        │   ├── roomService.js      Room code generation
        │   └── livekitService.js   Token signing
        └── socket/
            └── handlers.js         All real-time events (queue, admit, kick, end)
```

---

## Socket Events

| Client → Server | Purpose |
|---|---|
| `host:join-room` | Host subscribes to room channel |
| `host:get-queue` | Fetch current waiting guests |
| `host:admit-guest` | Admit a guest by ID |
| `host:remove-guest` | Remove a guest from queue |
| `host:kick-participant` | Kick participant mid-call |
| `host:end-room` | End the session for all |
| `guest:request-join` | Guest joins waiting queue |
| `conference:joined` | Participant announces presence |

| Server → Client | Purpose |
|---|---|
| `queue:update` | Refreshed guest list → host |
| `guest:admitted` | Triggers guest redirect to call |
| `guest:removed` | Triggers removed UI |
| `participant:kicked` | Triggers kicked screen |
| `room:ended` | Triggers session complete screen |

---

## Deployment

| Service | Platform | Notes |
|---|---|---|
| Frontend | Vercel | SPA rewrite rule in `vercel.json` |
| Backend | Render (free tier) | Cold starts ~30-60s after inactivity |
| Video infra | LiveKit Cloud (free tier) | WebRTC, no media server to self-host |
| Database | SQLite (file) | Ephemeral on Render — upgrade to Postgres to persist across deploys |

---

## Known Limitations / Next Steps

- SQLite is ephemeral on Render free tier — rooms lost on redeploy. Upgrade to Supabase Postgres when ready to productize.
- No user accounts — rooms identified by link code only.
- No recording support.
- Render free tier cold start is noticeable for first load.
