<p align="center">
  <img src="./docs/assets/banner.svg" alt="Recly - Record locally. Create together." width="100%" />
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181b?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/Akash504-ai/Recly/tags"><img src="https://img.shields.io/github/v/tag/Akash504-ai/Recly?include_prereleases&style=flat-square&color=18181b&label=version" alt="Version" /></a>
  <a href="https://github.com/Akash504-ai/Recly/stargazers"><img src="https://img.shields.io/github/stars/Akash504-ai/Recly?style=flat-square&color=18181b" alt="GitHub stars" /></a>
  <a href="https://github.com/Akash504-ai/Recly/issues"><img src="https://img.shields.io/github/issues/Akash504-ai/Recly?style=flat-square&color=18181b" alt="GitHub issues" /></a>
</p>

<p align="center">
  <a href="https://recly-psi.vercel.app"><strong>Try Recly</strong></a> &nbsp;&middot;&nbsp;
  <a href="./FEATURES.md"><strong>Documentation</strong></a> &nbsp;&middot;&nbsp;
  <a href="./ROADMAP.md"><strong>Roadmap</strong></a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/Akash504-ai/Recly/discussions"><strong>Community</strong></a>
</p>

<br />

Recly is an open-source, local-first alternative to Loom and Riverside. Record your screen, host collaborative recording sessions, and edit multi-participant videos directly from your browser.

Your recordings belong to you. Media is captured locally and shared only when you choose to upload it.

## Why Recly?

- **Browser-native.** No desktop application or mandatory installation.
- **Local-first.** Record and store media on your own device.
- **Independent tracks.** Each participant records their own audio and video, reducing dependence on the quality of the live connection.
- **Recoverable by design.** Incremental media storage, interrupted recording recovery and resumable uploads.
- **Open source.** Inspect, modify and self-host the software under the MIT License.

## What you can do

<table>
  <tr>
    <td width="33%" valign="top">
      <h3>Screen Recorder</h3>
      <p>Capture, edit and export recordings without leaving your browser.</p>
      <ul>
        <li>Screen, window and webcam capture</li>
        <li>Microphone recording</li>
        <li>Local recording library</li>
        <li>Video trimming</li>
        <li>MP4 and WebM exports</li>
        <li>Offline and PWA support</li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>Podcast Studio</h3>
      <p>Bring people together and capture independent participant tracks.</p>
      <ul>
        <li>Up to four participants</li>
        <li>Instant and scheduled rooms</li>
        <li>Real-time audio and video</li>
        <li>Waiting rooms and host controls</li>
        <li>Recording consent</li>
        <li>Resumable track sharing</li>
      </ul>
    </td>
    <td width="33%" valign="top">
      <h3>Video Editor</h3>
      <p>Turn individual recordings into a single edited video.</p>
      <ul>
        <li>Multi-track playback</li>
        <li>Timeline trimming</li>
        <li>Track alignment controls</li>
        <li>Individual audio controls</li>
        <li>Multiple video layouts</li>
        <li>720p and 1080p MP4 exports</li>
      </ul>
    </td>
  </tr>
</table>

## How it works

Recly separates real-time communication from recording and media processing.

```mermaid
flowchart LR
    A[Local Capture] --> B[IndexedDB]
    B --> C[Resumable Upload]
    C --> D[Media Storage]
    D --> E[Multi-track Editor]
    E --> F[FFmpeg Worker]
    F --> G[MP4 Export]
```

Participants communicate through WebRTC while recording their own media locally. Shared tracks are transferred in chunks and verified using SHA-256 checksums.

The host can preview, trim and align the available tracks before submitting a persistent export job. FFmpeg processes the final video without modifying the original recordings.

For the complete system design, see the [architecture documentation](./FEATURES.md#system-architecture).

## Technology

| | |
| :--- | :--- |
| Application | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, Prisma |
| Real-time | WebRTC, Socket.IO |
| Storage | PostgreSQL, IndexedDB, Filesystem |
| Media | MediaRecorder API, FFmpeg, FFmpeg.wasm |
| Infrastructure | Docker, Docker Compose |
| Testing | Vitest, Playwright, Integration Tests |

## Getting started

The screen recorder is available at **[recly-psi.vercel.app](https://recly-psi.vercel.app)**.

To run the complete application, including the podcast studio, follow the local setup below.

### Prerequisites

Node.js 24+, npm, Docker, FFmpeg and FFprobe.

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

Configure the environment variables using the [local setup guide](./FEATURES.md#getting-started).

### Start the backend

```bash
cd server

npx prisma generate
npx prisma migrate deploy

npm run dev
```

### Start the frontend

From the repository root, in a separate terminal:

```bash
npm run dev
```

Open [localhost:5173](http://localhost:5173).

## Documentation

| Resource | Description |
| :--- | :--- |
| [Features](./FEATURES.md#features) | Complete product capabilities |
| [Architecture](./FEATURES.md#system-architecture) | System design and component interactions |
| [Recording Pipeline](./FEATURES.md#recording-pipeline) | Media capture, storage and processing |
| [Engineering Decisions](./FEATURES.md#engineering-decisions) | Technical decisions and trade-offs |
| [Local Development](./FEATURES.md#getting-started) | Environment configuration and setup |
| [Testing](./FEATURES.md#testing) | Automated and manual validation |
| [Roadmap](./ROADMAP.md) | Future features, reliability and infrastructure |
| [Changelog](./CHANGELOG.md) | Version history and notable changes |

## Project status

| Component | Status |
| :--- | :--- |
| Screen Recorder | Publicly available |
| Podcast Studio | Locally tested beta |
| Multi-track Editor | Locally tested beta |
| Media Export Engine | Locally tested beta |
| Production Podcast Infrastructure | Planned |

The core recording, track sharing, editing and export workflows have been implemented and tested locally.

Production deployment, extended recording tests, guest session recovery and automatic track synchronization remain future work.

See the [engineering roadmap](./ROADMAP.md) for details.

## Contributing

Recly welcomes contributions across product development, documentation, accessibility, testing and infrastructure.

Read the [contribution guidelines](./CONTRIBUTING.md) before submitting a pull request.

- [Report a bug or request a feature](https://github.com/Akash504-ai/Recly/issues/new/choose)
- [Join the discussion](https://github.com/Akash504-ai/Recly/discussions)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Security Policy](./SECURITY.md)
- [Support](./SUPPORT.md)

## License

Recly is licensed under the [MIT License](./LICENSE). Third-party dependencies remain subject to their respective licenses.

---

<p align="center">
  Built and maintained by <a href="https://github.com/Akash504-ai">Akash Santra</a>.
</p>

<p align="center">
  <a href="https://akashsantra.vercel.app">Portfolio</a> &middot;
  <a href="https://www.linkedin.com/in/akashsantra/">LinkedIn</a> &middot;
  <a href="https://x.com/akashsantra999">X</a>
</p>
