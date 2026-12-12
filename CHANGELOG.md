# Changelog

Notable changes to Recly are documented in this file.

The format follows the principles of Keep a Changelog and Semantic Versioning.

## [Unreleased]

### Added

- Open-source contribution guidelines.
- MIT License.
- Community code of conduct.
- Security and support policies.
- Structured GitHub issue templates.
- Pull request template.
- Repository code ownership.
- Automated dependency update configuration.
- Technical documentation and engineering roadmap.

## [2.0.0-beta.1] - 2026-12-12

### Added

- Instant and scheduled podcast rooms.
- Support for up to four participants.
- WebRTC audio and video communication.
- Socket.IO signaling and room events.
- Waiting rooms and participant management.
- Recording consent management.
- Individual participant media recording.
- Chunk-based IndexedDB recording storage.
- Interrupted recording recovery.
- Resumable uploads with checksum verification.
- Shared recording library.
- Host session recovery.
- Multi-track podcast editor.
- Timeline playback and trimming.
- Participant track selection and offset controls.
- Individual volume and mute controls.
- Grid, side-by-side and speaker layouts.
- Authenticated media previews.
- Persistent FFmpeg export jobs.
- Combined MP4 exports in 720p and 1080p.
- PostgreSQL and Prisma backend.
- Docker-based local database infrastructure.
- Backend integration and media processing tests.

### Known Limitations

- Podcast backend is not deployed publicly.
- Extended multi-hour recording tests remain pending.
- Guest session recovery requires further work.
- Precise automatic track synchronization is not implemented.
- Production TURN infrastructure is not configured.

## [1.0.0] - 2026-12-12

### Added

- Browser-based screen recording.
- Microphone and webcam capture.
- Local recording library.
- Video trimming.
- MP4 and WebM exports.
- Dashboard and theme support.
- Progressive Web App support.
- Offline functionality.
- Automated frontend tests.
- Initial Vercel deployment.

[Unreleased]: https://github.com/Akash504-ai/Recly/compare/v2.0.0-beta.1...main
[2.0.0-beta.1]: https://github.com/Akash504-ai/Recly/compare/v1.0.0...v2.0.0-beta.1
[1.0.0]: https://github.com/Akash504-ai/Recly/releases/tag/v1.0.0
