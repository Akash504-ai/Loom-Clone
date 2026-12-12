<br>

<p align="center">
  <img src="./docs/assets/banner.svg" alt="Recly" width="100%">
</p>

<br>

<p align="center">
  Open-source screen recording and podcast studio.<br>
  Local-first. Browser-native. Self-hostable.
</p>

<p align="center">
  <a href="https://recly-psi.vercel.app">Website</a> &nbsp;&middot;&nbsp;
  <a href="./FEATURES.md">Documentation</a> &nbsp;&middot;&nbsp;
  <a href="./ROADMAP.md">Roadmap</a> &nbsp;&middot;&nbsp;
  <a href="https://github.com/Akash504-ai/Recly/discussions">Community</a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-black?style=flat-square" alt="License"></a>
  <a href="https://github.com/Akash504-ai/Recly/tags"><img src="https://img.shields.io/github/v/tag/Akash504-ai/Recly?include_prereleases&style=flat-square&color=black&label=version" alt="Version"></a>
  <a href="https://github.com/Akash504-ai/Recly/stargazers"><img src="https://img.shields.io/github/stars/Akash504-ai/Recly?style=flat-square&color=black" alt="Stars"></a>
</p>

<br>

Recly is an open-source alternative to Loom and Riverside. Record your screen, collaborate with others, and edit videos directly in your browser.
<br>
Your recordings stay on your device until you decide to share them.

<br>

**Getting started**
<br>
Try the [screen recorder](https://recly-psi.vercel.app) directly in your browser, or run Recly locally with Node.js 24+.

```bash
git clone https://github.com/Akash504-ai/Recly.git
cd Recly
npm install
npm run dev
```

Open [localhost:5173](http://localhost:5173).

<br>

**Podcast studio**
<br>
Running the podcast studio requires Docker, FFmpeg and FFprobe.
<br>
Start the database and install the backend dependencies.

```bash
docker compose up -d --wait
cd server
npm install
```

Configure your environment variables using the [setup guide](./FEATURES.md#getting-started).
<br>
Initialize the database and start the backend.

```bash
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Keep the frontend and backend running in separate terminals.

<br>

**Development**
<br>
Run linting, automated tests and the production build from the repository root.

```bash
npm run check
```

For backend validation:

```bash
cd server
npm run typecheck
npm run build
```

See the [technical documentation](./FEATURES.md) for the complete development environment and integration tests.

<br>

**Explore the project**
<br>
[Documentation](./FEATURES.md) - Features, architecture and implementation.
<br>
[Roadmap](./ROADMAP.md) - Upcoming features and engineering plans.
<br>
[Changelog](./CHANGELOG.md) - Release history and notable changes.
<br>
[Contributing](./CONTRIBUTING.md) - Guidelines for contributing to Recly.
<br>
[Support](./SUPPORT.md) - Questions, feedback and assistance.

<br>

**Community**
<br>
Found a bug, have an idea, or want to contribute?
<br>
[Open an issue](https://github.com/Akash504-ai/Recly/issues/new/choose) or [start a discussion](https://github.com/Akash504-ai/Recly/discussions).

<br>

<sub>Recly is under active development. The podcast studio and multi-track editor are locally tested beta features. Production podcast infrastructure is not yet deployed.</sub>

<br>

---

<br>

<p align="center">
  <sub>
    <a href="./LICENSE">MIT License</a> &nbsp;&middot;&nbsp;
    <a href="./SECURITY.md">Security</a> &nbsp;&middot;&nbsp;
    <a href="./CODE_OF_CONDUCT.md">Code of Conduct</a>
  </sub>
</p>

<p align="center">
  <sub>Built and maintained by <a href="https://github.com/Akash504-ai">Akash Santra</a>.</sub><br>
  <sub>Open source, from the first recording to the final export.</sub>
</p>

<br>
