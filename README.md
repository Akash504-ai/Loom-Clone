<br />

<p align="center">
  <img src="./docs/assets/banner.svg" alt="Recly" width="760" />
</p>

<h3 align="center">
  The open-source recording studio for the web.
</h3>

<p align="center">
  Record your screen. Host podcasts. Edit videos.<br />
  Your browser, your recordings, your control.
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square" alt="License" /></a>
  <a href="https://github.com/Akash504-ai/Recly/tags"><img src="https://img.shields.io/github/v/tag/Akash504-ai/Recly?include_prereleases&style=flat-square&color=18181b" alt="Version" /></a>
  <a href="https://github.com/Akash504-ai/Recly/stargazers"><img src="https://img.shields.io/github/stars/Akash504-ai/Recly?style=flat-square&color=18181b" alt="Stars" /></a>
</p>

<p align="center">
  <a href="https://recly-psi.vercel.app"><b>Website</b></a>
  &nbsp;&nbsp;&bull;&nbsp;&nbsp;
  <a href="./FEATURES.md"><b>Documentation</b></a>
  &nbsp;&nbsp;&bull;&nbsp;&nbsp;
  <a href="./ROADMAP.md"><b>Roadmap</b></a>
  &nbsp;&nbsp;&bull;&nbsp;&nbsp;
  <a href="https://github.com/Akash504-ai/Recly/discussions"><b>Community</b></a>
</p>

<br />

## Introduction

Recly is an open-source, local-first alternative to Loom and Riverside, built entirely for the browser.

It brings screen recording, collaborative podcast recording and multi-track video editing into a single application.

Recordings are stored locally on your device. No mandatory installation or automatic media uploads.

<br />

## Features

### Screen recording

Record your screen, microphone and webcam directly from your browser.

- Screen, window and browser tab capture
- Local recording library
- Video trimming and conversion
- MP4 and WebM exports
- Offline recording and PWA support

<br />

### Podcast studio

Create a recording room, invite participants and record independent audio and video tracks.

- Instant and scheduled recording sessions
- Up to four participants per room
- Real-time communication using WebRTC
- Waiting rooms, host controls and recording consent
- Local recording recovery
- Resumable media uploads with SHA-256 verification

<br />

### Video editing

Combine participant recordings into a single video without modifying the original media.

- Multi-track playback and timeline trimming
- Individual volume, mute and alignment controls
- Grid, side-by-side and speaker layouts
- Persistent background export jobs
- 720p and 1080p MP4 exports

<br />

## Architecture

Recly separates live communication, local recording and media processing.

```mermaid
flowchart TD
    A[Participants] <-->|WebRTC| B[Live Studio]
    A --> C[Local Media Capture]
    C --> D[IndexedDB]
    D -->|Resumable Upload| E[Media Storage]
    E --> F[Multi-track Editor]
    F --> G[FFmpeg Worker]
    G --> H[Final MP4]
```

Each participant records their own media independently of the live call. Tracks can then be shared with the host, edited and exported into a combined video.

Read more about the [system architecture](./FEATURES.md#system-architecture) and [recording pipeline](./FEATURES.md#recording-pipeline).

<br />

## Built with

<p>
  <img src="https://skillicons.dev/icons?i=ts,react,vite,tailwind,nodejs,express,postgres,prisma,docker" alt="Technology stack" />
</p>

WebRTC &middot; Socket.IO &middot; IndexedDB &middot; FFmpeg &middot; Vitest &middot; Playwright

<br />

## Getting started

The screen recorder can be accessed through the [website](https://recly-psi.vercel.app).

The complete application, including the podcast studio, can be run locally.

### Prerequisites

- Node.js 24+
- Docker and Docker Compose
- FFmpeg and FFprobe

### Installation

```bash
git clone https://github.com/Akash504-ai/Recly.git
cd Recly

npm install

cd server
npm install
cd ..

docker compose up -d --wait
```

Configure the environment variables by following the [setup guide](./FEATURES.md#getting-started).

### Start the backend

```bash
cd server

npx prisma generate
npx prisma migrate deploy

npm run dev
```

### Start the frontend

Open another terminal from the repository root.

```bash
npm run dev
```

Visit **http://localhost:5173**.

<br />

## Documentation

| Resource | Description |
| :--- | :--- |
| [Features](./FEATURES.md) | Product capabilities and technical documentation |
| [Architecture](./FEATURES.md#system-architecture) | System design and component interactions |
| [Development](./FEATURES.md#getting-started) | Local environment and setup |
| [Testing](./FEATURES.md#testing) | Automated and manual testing |
| [Roadmap](./ROADMAP.md) | Future development and infrastructure |
| [Changelog](./CHANGELOG.md) | Release history |

<br />

## Project status

> [!NOTE]
> Recly is currently in active development. The podcast studio and multi-track editor are locally tested beta features. Production podcast infrastructure, extended recording tests and additional reliability improvements are planned.

Follow the [roadmap](./ROADMAP.md) for upcoming improvements.

<br />

## Contributing

Contributions are welcome, whether you are fixing a bug, improving documentation or building something new.

Read the [contribution guidelines](./CONTRIBUTING.md) to get started.

<p>
  <a href="https://github.com/Akash504-ai/Recly/issues/new/choose">Open an issue</a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/Akash504-ai/Recly/discussions">Join the discussion</a>
  &nbsp;&middot;&nbsp;
  <a href="./CODE_OF_CONDUCT.md">Code of conduct</a>
  &nbsp;&middot;&nbsp;
  <a href="./SECURITY.md">Security</a>
</p>

<br />

## License

Released under the [MIT License](./LICENSE). Third-party dependencies remain subject to their respective licenses.

<br />

---

<p align="center">
  <sub>Built and maintained by <a href="https://github.com/Akash504-ai">Akash Santra</a>.</sub>
</p>

<p align="center">
  <sub>If you find Recly useful, consider giving it a star.</sub>
</p>

<br />
