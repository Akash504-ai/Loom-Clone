# Recly

A local-first screen recording and collaborative podcast platform built for creators, developers, and remote teams.

Recly combines browser-based screen recording with a multi-participant podcast studio, individual media tracks, resumable uploads, and a multi-track video editor.

## Live Demo

- Screen Recorder: https://recly-psi.vercel.app
- Repository: https://github.com/Akash504-ai/Loom-Clone

The screen recorder is deployed publicly. The podcast studio is currently available through local development on the `feat/v2-podcast-studio` branch.

## Features

### Screen Recorder

- Screen and window recording
- Microphone and webcam capture
- Local recording library
- Video trimming
- MP4 and WebM export
- Offline support
- Installable Progressive Web App
- Local-first recording storage

### Podcast Studio

- Instant and scheduled podcast rooms
- Support for up to four participants
- Configurable room durations from one to four hours
- Shareable invitation links
- Waiting room and participant management
- Real-time audio and video communication
- Microphone and camera selection
- In-room chat
- Recording consent management
- Individual participant recordings
- Chunk-based local media storage
- Interrupted recording recovery
- Resumable track uploads
- Upload progress tracking
- Shared recording library
- Host session recovery

### Podcast Editor

- Multi-track video preview
- Timeline playback and seeking
- Video trimming
- Individual participant selection
- Track offset adjustment
- Individual volume and mute controls
- Grid, side-by-side and speaker layouts
- Fit and fill video modes
- 720p and 1080p exports
- Configurable export quality
- Combined MP4 generation
- Background export processing
- Export progress tracking
- Export cancellation
- Individual original track downloads

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS, Framer Motion, Lucide |
| Backend | Node.js, Express |
| Real-time Communication | WebRTC, Socket.IO |
| Database | PostgreSQL |
| ORM | Prisma |
| Local Storage | IndexedDB |
| Media Capture | MediaRecorder API, MediaDevices API |
| Media Processing | FFmpeg, FFprobe, FFmpeg.wasm |
| Authentication | JWT, Host Recovery Credentials |
| Validation | Zod |
| Infrastructure | Docker, Docker Compose |
| Testing | Vitest, Playwright, Integration Tests |
| Deployment | Vercel |
| Offline Support | Service Workers, Workbox, PWA |

## System Architecture

```mermaid
flowchart TD
    A[Host Browser]
    B[Guest Browsers]
    C[React Frontend]
    D[Express API]
    E[Socket.IO Signaling]
    F[(PostgreSQL)]
    G[(Browser IndexedDB)]
    H[Resumable Upload Service]
    I[(Server Media Storage)]
    J[Persistent Export Queue]
    K[FFmpeg Export Worker]
    L[Combined MP4]

    A <-->|WebRTC Media| B
    A --> C
    B --> C
    C <-->|Room Events and Signaling| E
    C <-->|REST API| D
    D --> F
    E --> F
    C -->|Local Media Chunks| G
    G -->|Explicit Track Sharing| H
    H --> I
    H --> F
    D --> J
    J --> F
    J --> K
    I --> K
    K --> L
    L -->|Authenticated Download| C
```

## Recording Pipeline

```mermaid
flowchart LR
    A[Media Capture] --> B[MediaRecorder]
    B --> C[Recording Chunks]
    C --> D[IndexedDB]
    D --> E[Resumable Upload]
    E --> F[Checksum Verification]
    F --> G[Server Storage]
    G --> H[Multi-track Editor]
    H --> I[Export Job]
    I --> J[FFmpeg Processing]
    J --> K[Combined MP4]
```

Each participant records their own media locally. The recording does not depend entirely on the quality of the remote WebRTC connection.

Original tracks are stored in the browser and shared explicitly by participants. Uploaded tracks are verified using SHA-256 checksums before becoming available for editing and export.

The host can combine the available participant tracks into a single MP4 while preserving the original recordings.

## Engineering Decisions

### Local-first recording

Media is captured and stored on the participant's device before being transferred to the backend. This reduces dependence on continuous network connectivity during recording.

### Peer-to-peer communication

WebRTC provides real-time audio and video communication. Socket.IO handles signaling, room events, participant state and chat.

### Chunk-based storage

Recording data is written incrementally to IndexedDB instead of keeping an entire podcast recording in browser memory.

### Resumable uploads

Media is transferred in smaller parts with checksum verification, retry handling and upload progress tracking.

### Persistent export jobs

Video exports are represented as persistent database jobs. A background worker prepares the original tracks and uses native FFmpeg to generate the final video.

### Recording recovery

Browser Web Locks and persistent recording metadata help detect and recover interrupted local recordings.

### Privacy

Participants must provide recording consent. Original podcast tracks are not automatically uploaded to the backend.

## Getting Started

### Prerequisites

- Node.js 24 or newer
- npm
- Docker Desktop
- Docker Compose
- FFmpeg and FFprobe available in PATH
- A modern Chromium-based browser

### Clone the repository

```bash
git clone https://github.com/Akash504-ai/Loom-Clone.git
cd Loom-Clone
git checkout feat/v2-podcast-studio
```

### Install dependencies

```bash
npm install
cd server
npm install
cd ..
```

### Start PostgreSQL

```bash
docker compose up -d --wait
```

### Frontend environment

Create `.env.local` in the project root:

```env
VITE_PODCAST_API_URL=http://localhost:4000
```

### Backend environment

Create `server/.env`:

```env
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://recly:recly_local_dev@127.0.0.1:5435/recly?schema=public
JWT_SECRET=replace-with-a-random-secret
MAX_ROOM_PARTICIPANTS=4
STUN_URL=stun:stun.l.google.com:19302
UPLOAD_STORAGE_DIR=./storage
FFMPEG_PATH=ffmpeg
FFPROBE_PATH=ffprobe
EXPORT_MAX_CONCURRENT=1
EXPORT_RETENTION_HOURS=24
```

Generate a secure JWT secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Replace the JWT_SECRET placeholder with the generated value.

The database credentials above are intended only for local development.

### Initialize the database

```bash
cd server
npx prisma generate
npx prisma migrate deploy
```

### Start the backend

```bash
npm run dev
```

### Start the frontend

Open another terminal from the project root:

```bash
npm run dev
```

### Local services

| Service | Address |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend | http://localhost:4000 |
| Health Check | http://localhost:4000/health |
| Readiness Check | http://localhost:4000/ready |
| PostgreSQL | localhost:5435 |

## Project Structure

```text
Recly/
├── src/
│   ├── components/
│   │   └── podcast/
│   │       ├── studio/
│   │       ├── library/
│   │       └── editor/
│   ├── hooks/
│   │   └── podcast/
│   ├── lib/
│   │   └── podcast/
│   │       ├── recording/
│   │       ├── storage/
│   │       ├── recovery/
│   │       ├── transfer/
│   │       └── editor/
│   └── types/
├── server/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   │   ├── recording/
│   │   │   ├── storage/
│   │   │   └── export/
│   │   ├── socket/
│   │   └── types/
│   └── tests/
├── tests/
├── compose.yaml
├── README.md
└── ROADMAP.md
```

## Testing

Frontend:

```bash
npm run lint
npm run test
npm run build
npm run test:e2e
```

Backend:

```bash
cd server

npm run typecheck
npm run build

npm run test:rooms
npm run test:signaling
npm run test:recording
npm run test:upload
npm run test:export-layout
npm run test:export-media
npm run test:preview-range
npm run test:export-api
```

Backend integration tests require a running PostgreSQL instance. Media export tests require FFmpeg and FFprobe. Some export API tests require existing uploaded test recordings.

Use a dedicated local test database, not a production database.

### Validation

During development, the project passed 189 automated checks across frontend utilities, room management, signaling, recording, uploads and media exports.

The combined podcast editor was also manually verified for:

- Multi-participant video playback
- Side-by-side video layout
- Combined audio playback
- Timeline seeking
- Video trimming
- Volume and mute controls
- Combined MP4 generation and playback

## Project Status

| Version | Status |
| --- | --- |
| v1.0.0 - Screen Recorder | Deployed |
| v2.0.0 - Podcast Studio | Local development and testing |

The core podcast recording, track sharing, editing and export workflows have been implemented and tested locally.

Production deployment, cross-network TURN infrastructure, guest session recovery, precise track synchronization and extended recording stress tests remain future work.

## Roadmap

See [ROADMAP.md](ROADMAP.md) for future features, architectural improvements, security hardening and scaling strategies.

## Author

Akash Santra

- GitHub: https://github.com/Akash504-ai
- Portfolio: https://akashsantra.vercel.app
- LinkedIn: https://www.linkedin.com/in/akashsantra/
- X: https://x.com/akashsantra999
