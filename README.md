<br>

<p align="center">
  <img src="./docs/assets/banner.svg" alt="Recly" width="680">
</p>

<h3 align="center">The open-source recording studio for the web.</h3>

<p align="center">
  Record your screen. Host podcasts. Edit videos.<br>
  Everything from your browser.
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-18181b?style=flat-square" alt="License"></a>
  <a href="https://github.com/Akash504-ai/Recly/tags"><img src="https://img.shields.io/github/v/tag/Akash504-ai/Recly?include_prereleases&style=flat-square&color=18181b" alt="Version"></a>
  <a href="https://github.com/Akash504-ai/Recly/stargazers"><img src="https://img.shields.io/github/stars/Akash504-ai/Recly?style=flat-square&color=18181b" alt="Stars"></a>
</p>

<p align="center">
  <a href="https://recly-psi.vercel.app"><b>Website</b></a> &nbsp;&middot;&nbsp;
  <a href="./FEATURES.md"><b>Documentation</b></a> &nbsp;&middot;&nbsp;
  <a href="./ROADMAP.md"><b>Roadmap</b></a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/Akash504-ai/Recly/discussions"><b>Community</b></a>
</p>

<br>

## About

Recly is an open-source, local-first alternative to Loom and Riverside.

A single workspace for screen recording, collaborative podcasts and video editing. Recordings stay on your device until you choose to share them.

No desktop application. No mandatory installation.

<br>

## Features

**Screen recording**<br>
Capture your screen, microphone and webcam. Trim, export and manage recordings locally, even offline.

**Podcast studio**<br>
Host instant or scheduled recording sessions with up to four participants, powered by WebRTC.

**Local-first recording**<br>
Capture independent participant tracks with incremental storage and interrupted recording recovery.

**Resumable uploads**<br>
Share recordings with the host through resumable, checksum-verified media transfers.

**Multi-track editing**<br>
Preview, trim and align recordings with individual audio controls and multiple video layouts.

**Video exports**<br>
Export combined videos in 720p or 1080p through persistent FFmpeg processing jobs.

<br>

Explore the complete [feature documentation](./FEATURES.md).

<br>

## Getting started

Try the screen recorder at [recly-psi.vercel.app](https://recly-psi.vercel.app).

To run the complete application locally, you will need Node.js 24+, Docker, FFmpeg and FFprobe.

<br>

**Clone the repository**

```bash
git clone https://github.com/Akash504-ai/Recly.git
cd Recly
```

**Install dependencies**

```bash
npm install
cd server
npm install
cd ..
```

**Start the database**

```bash
docker compose up -d --wait
```

Configure your environment variables using the [setup guide](./FEATURES.md#getting-started).

**Start the backend**

```bash
cd server
npx prisma generate
npx prisma migrate deploy
npm run dev
```

**Start the frontend**

From the repository root, in another terminal:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

<br>

## Documentation

[Features & Architecture](./FEATURES.md)<br>
Product capabilities, system design and implementation details.

[Development Roadmap](./ROADMAP.md)<br>
Upcoming features, infrastructure and scaling plans.

[Changelog](./CHANGELOG.md)<br>
Release history and notable changes.

[Contributing](./CONTRIBUTING.md)<br>
Everything you need to start contributing.

<br>

## Project status

Recly is in active development.

The screen recorder is publicly available. The podcast studio and multi-track editor are locally tested beta features.

Production podcast infrastructure and extended recording reliability tests are planned.

<br>

## Community

Contributions, feedback and ideas are welcome.

[Report an issue](https://github.com/Akash504-ai/Recly/issues/new/choose) &nbsp;&middot;&nbsp;
[Start a discussion](https://github.com/Akash504-ai/Recly/discussions) &nbsp;&middot;&nbsp;
[Contribute](./CONTRIBUTING.md)

<br>

## License

Released under the [MIT License](./LICENSE). Third-party dependencies retain their respective licenses.

[Code of Conduct](./CODE_OF_CONDUCT.md) &nbsp;&middot;&nbsp;
[Security](./SECURITY.md) &nbsp;&middot;&nbsp;
[Support](./SUPPORT.md)

<br>

---

<br>

<p align="center">
  <sub>Built and maintained by <a href="https://github.com/Akash504-ai">Akash Santra</a>.</sub><br>
  <sub>Open source, from the first recording to the final export.</sub>
</p>

<br>
