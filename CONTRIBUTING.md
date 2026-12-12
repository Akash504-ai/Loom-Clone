# Contributing to Recly

Thanks for your interest in contributing to Recly.

Recly is an open-source, local-first screen recorder and collaborative podcast studio. Contributions to the product, documentation, testing, accessibility and infrastructure are welcome.

## Getting Started

Before contributing, read:

- [README](README.md)
- [Technical Documentation](FEATURES.md)
- [Engineering Roadmap](ROADMAP.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)

## Ways to Contribute

- Fix bugs
- Improve documentation
- Improve accessibility and user experience
- Add automated tests
- Improve recording reliability
- Optimize media processing
- Improve security and performance
- Work on features from the roadmap

For major features or architectural changes, open an issue before starting implementation.

## Development Setup

### Prerequisites

- Node.js 24+
- npm
- Git
- Docker and Docker Compose
- FFmpeg and FFprobe
- A modern Chromium-based browser

### Fork and Clone

Fork the repository on GitHub, then run:

```bash
git clone https://github.com/YOUR_USERNAME/Recly.git
cd Recly

git remote add upstream https://github.com/Akash504-ai/Recly.git
```

### Install Dependencies

```bash
npm install
cd server
npm install
cd ..
```

Follow the environment configuration and database setup instructions in [FEATURES.md](FEATURES.md#getting-started).

### Create a Branch

```bash
git switch main
git pull upstream main
git switch -c feat/your-feature
```

Use descriptive branch names:

- feat/feature-name
- fix/bug-name
- docs/documentation-change
- test/test-description
- refactor/component-name
- chore/maintenance-task

## Development Guidelines

- Use TypeScript for application code.
- Follow the existing project structure.
- Keep components and services focused.
- Avoid unnecessary dependencies.
- Validate external inputs.
- Handle errors explicitly.
- Preserve existing recording and export functionality.
- Never commit secrets, credentials or personal media.
- Keep original recordings independent of edited exports.
- Require explicit permission before uploading participant media.

## Testing

Run frontend checks before submitting a pull request:

```bash
npm run check
```

For backend changes:

```bash
cd server
npm run typecheck
npm run build
```

Run the relevant integration tests listed in [FEATURES.md](FEATURES.md#testing).

Use a dedicated development database and synthetic media for testing.

## Commit Messages

Use Conventional Commits where practical.

Examples:

```text
feat: add audio-only podcast rooms
fix: handle interrupted recording uploads
docs: improve local development setup
test: add recording recovery tests
refactor: simplify export worker lifecycle
chore: update development dependencies
```

## Pull Requests

1. Keep changes focused on a single problem.
2. Explain what changed and why.
3. Link the relevant issue.
4. Include screenshots for visual changes.
5. Describe how the changes were tested.
6. Document any limitations or breaking changes.
7. Ensure automated checks pass.

Pull requests may require changes before being merged.

## Reporting Bugs

Use the GitHub issue tracker:

https://github.com/Akash504-ai/Recly/issues

Include reproduction steps, expected behavior, actual behavior, browser information and relevant logs.

Do not include credentials, private recordings or sensitive personal information.

## Security Vulnerabilities

Do not report security vulnerabilities through public issues.

Follow the instructions in [SECURITY.md](SECURITY.md).

## License

By submitting a contribution, you agree that your contribution may be distributed under the project's MIT License.

Thank you for helping improve Recly.
