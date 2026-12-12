<p align="center">
  <img alt="Recly - Record locally. Create together." src="./docs/assets/banner.svg" width="820" />
</p>

<p align="center">
  <a href="./LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square" /></a>
  <a href="https://github.com/Akash504-ai/Recly/releases"><img alt="Version" src="https://img.shields.io/badge/version-2.0.0--beta.1-18181b?style=flat-square" /></a>
  <a href="https://github.com/Akash504-ai/Recly/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/Akash504-ai/Loom-Clone?style=flat-square&color=18181b" /></a>
  <a href="https://recly-psi.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/demo-live-ef4444?style=flat-square" /></a>
  <a href="https://x.com/akashsantra999"><img alt="Follow on X" src="https://img.shields.io/badge/follow-@akashsantra999-18181b?style=flat-square&logo=x" /></a>
</p>

<p align="center">
  <a href="https://recly-psi.vercel.app"><strong>Live Demo</strong></a> &middot;
  <a href="./FEATURES.md"><strong>Documentation</strong></a> &middot;
  <a href="./ROADMAP.md"><strong>Roadmap</strong></a>
</p>

Recly is a local-first screen recorder and collaborative podcast studio for the web. Record your screen, bring people into a room, capture individual audio and video tracks, and turn them into a single edited video.

No desktop application. No installation required. Your original recordings stay on your device until you choose to share them.

- Screen, microphone and webcam recording with offline support
- Instant and scheduled podcast rooms for up to four participants
- Real-time audio and video powered by WebRTC
- Individual participant recordings with local crash recovery
- Resumable media uploads with SHA-256 integrity verification
- Multi-track editor with trimming, track offsets and audio controls
- Grid, side-by-side and speaker layouts with 720p and 1080p MP4 exports
- Persistent background export jobs powered by FFmpeg

## Try it

The screen recorder is available at **[recly-psi.vercel.app](https://recly-psi.vercel.app)**.

The podcast studio is available on the [`feat/v2-podcast-studio`](https://github.com/Akash504-ai/Recly/tree/feat/v2-podcast-studio) branch and can be run locally.

## How it works

Each participant records their own media locally while communicating through WebRTC. Original tracks are stored incrementally in IndexedDB and can be shared with the host through resumable uploads.

The host can preview, trim, align and combine the available tracks. A background FFmpeg worker generates the final MP4 without modifying the original recordings.

## Built with

React, TypeScript, Vite, Tailwind CSS, Node.js, Express, WebRTC, Socket.IO, PostgreSQL, Prisma, IndexedDB, FFmpeg and Docker.

## Quick start

Requires Node.js 24+, Docker, FFmpeg and FFprobe.

```bash
git clone https://github.com/Akash504-ai/Recly.git
cd Loom-Clone
git checkout feat/v2-podcast-studio

npm install
cd server && npm install && cd ..

docker compose up -d --wait
```

Configure the frontend and backend environment variables using the [setup guide](./FEATURES.md#getting-started).

Initialize the database and start the backend:

```bash
cd server
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Start the frontend in another terminal:

```bash
npm run dev
```

Open **http://localhost:5173**.

## Documentation

- [Features](./FEATURES.md#features) - Complete product capabilities
- [Architecture](./FEATURES.md#system-architecture) - System design and component interactions
- [Recording pipeline](./FEATURES.md#recording-pipeline) - Media capture, storage and processing
- [Engineering decisions](./FEATURES.md#engineering-decisions) - Technical implementation choices
- [Local setup](./FEATURES.md#getting-started) - Environment configuration and installation
- [Testing](./FEATURES.md#testing) - Automated and manual validation
- [Roadmap](./ROADMAP.md) - Future features, infrastructure and scaling

## Status

The screen recorder is deployed publicly. The podcast studio is a locally tested beta with working multi-participant recording, track sharing, editing and combined video export.

Production deployment, extended recording stress tests and additional reliability improvements are documented in the [roadmap](./ROADMAP.md).

## Contributing

Contributions are welcome. Whether you are fixing a bug, improving documentation or working on a new feature, start with the [contribution guidelines](./CONTRIBUTING.md).

- [Open an issue](https://github.com/Akash504-ai/Recly/issues/new/choose)
- [Discussions](https://github.com/Akash504-ai/Recly/discussions)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Security Policy](./SECURITY.md)
- [Support](./SUPPORT.md)
- [Changelog](./CHANGELOG.md)

## License

Recly is licensed under the [MIT License](./LICENSE).

## Author

Built by [Akash Santra](https://github.com/Akash504-ai).

[Portfolio](https://akashsantra.vercel.app) &middot; [LinkedIn](https://www.linkedin.com/in/akashsantra/) &middot; [X](https://x.com/akashsantra999)
