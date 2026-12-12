# Recly - Engineering Roadmap

This document describes potential future development of Recly, including product features, architectural improvements, reliability, security and scaling strategies.

The current implementation is a functional local-first screen recorder and collaborative podcast studio. The following items are proposed improvements, not claims about existing functionality.

## 1. Immediate Technical Improvements

- [ ] Secure guest session recovery
- [ ] Correct recording completion status for all participants
- [ ] Expected participant and missing-track indicators
- [ ] Recording readiness checks for every participant
- [ ] Automatic track sharing with explicit participant permission
- [ ] Persistent upload recovery across browser restarts
- [ ] Improved network reconnection handling
- [ ] Recording lifecycle race-condition fixes
- [ ] Global recording indicators during navigation
- [ ] Improved browser storage management
- [ ] Dependency vulnerability remediation
- [ ] Consistent application version management

## 2. Recording Engine

- [ ] Server-clock synchronization
- [ ] Automatic participant track alignment
- [ ] Audio and video timestamp synchronization
- [ ] Audio drift detection and correction
- [ ] Adaptive recording bitrate
- [ ] Configurable recording quality
- [ ] 4K recording support where supported
- [ ] Separate microphone and system audio tracks
- [ ] Background recording reliability improvements
- [ ] Origin Private File System support
- [ ] Recording integrity verification
- [ ] Storage quota forecasting
- [ ] Multi-hour recording stress testing

## 3. Podcast Studio

- [ ] Screen sharing inside podcast rooms
- [ ] Audio-only podcast rooms
- [ ] Virtual backgrounds
- [ ] Background noise suppression
- [ ] Echo cancellation controls
- [ ] Audio level meters
- [ ] Push-to-talk
- [ ] Live captions
- [ ] Host and co-host roles
- [ ] Participant reconnection without losing identity
- [ ] Recording pause and resume
- [ ] Session notes and timestamps
- [ ] Calendar integration
- [ ] Scheduled room notifications
- [ ] Public and private podcast rooms

## 4. Video Editor

- [ ] Audio waveform visualization
- [ ] Frame-accurate seeking
- [ ] Non-destructive editing
- [ ] Split and merge clips
- [ ] Drag-and-drop timeline
- [ ] Multi-segment editing
- [ ] Automatic silence removal
- [ ] Active speaker detection
- [ ] Automatic speaker switching
- [ ] Audio normalization
- [ ] Background music
- [ ] Intro and outro templates
- [ ] Text overlays
- [ ] Captions and subtitles
- [ ] Custom branding
- [ ] Video transitions
- [ ] Undo and redo
- [ ] Editor project autosave
- [ ] Vertical and square video exports
- [ ] Audio-only exports
- [ ] Proxy media generation for smoother editing

## 5. AI Features

- [ ] Automatic podcast transcription
- [ ] Speaker diarization
- [ ] Searchable transcripts
- [ ] Transcript-based video editing
- [ ] Podcast summaries
- [ ] Automatic chapter generation
- [ ] Highlight detection
- [ ] Short-form clip generation
- [ ] Filler word detection
- [ ] AI-assisted audio cleanup
- [ ] Subtitle translation
- [ ] Podcast title and description generation
- [ ] Semantic search across recordings
- [ ] Natural language editing commands

Possible technologies:

- Whisper or equivalent speech-to-text models
- FFmpeg audio processing
- PostgreSQL full-text search
- pgvector for semantic retrieval
- Background AI processing workers

AI processing should be optional and require appropriate permission before sending participant media to external providers.

## 6. Collaboration and Product Features

- [ ] User accounts
- [ ] Personal workspaces
- [ ] Team workspaces
- [ ] Role-based access control
- [ ] Shared recording folders
- [ ] Timestamp-based comments
- [ ] Password-protected recording links
- [ ] Expiring share links
- [ ] Recording access management
- [ ] Recording analytics
- [ ] Cloud backup
- [ ] Recording retention settings
- [ ] Media deletion and consent revocation workflows
- [ ] Public developer API
- [ ] Webhook integrations

## 7. Real-Time Infrastructure Scaling

### Current architecture

Recly uses a WebRTC peer-to-peer mesh for participant communication and Socket.IO for signaling.

This architecture is appropriate for small rooms, but each participant must maintain connections to other participants.

For N participants, a full mesh requires N(N-1)/2 peer connections across the room.

### Phase 1 - Improve the existing mesh

- Deploy a production TURN server using coturn
- Generate short-lived TURN credentials
- Improve ICE restart handling
- Monitor packet loss, jitter and round-trip time
- Adapt media quality to available bandwidth
- Improve connection recovery

### Phase 2 - Distributed signaling

- Run multiple signaling server instances
- Use the Socket.IO Redis adapter
- Move shared room presence out of process memory
- Implement distributed participant session ownership
- Configure load balancer session affinity where required
- Introduce connection draining during deployments

### Phase 3 - Selective Forwarding Unit

For larger rooms, migrate real-time media communication from peer-to-peer mesh to an SFU architecture.

Possible technologies:

- LiveKit
- mediasoup
- Janus
- Pion WebRTC

An SFU can reduce participant upload requirements by forwarding media streams centrally. Local participant recording can remain independent of the real-time communication architecture.

## 8. Storage Architecture

### Current implementation

- IndexedDB for local recordings
- Local filesystem for uploaded media
- PostgreSQL for recording metadata and upload state

### Proposed improvements

- [ ] S3-compatible object storage
- [ ] Presigned multipart uploads
- [ ] Direct browser-to-storage uploads
- [ ] Fixed-size upload part aggregation
- [ ] Resumable multipart upload sessions
- [ ] Content integrity verification
- [ ] Storage lifecycle policies
- [ ] Automatic cleanup of abandoned uploads
- [ ] Per-user and per-workspace storage quotas
- [ ] Media retention policies
- [ ] CDN-backed authenticated playback
- [ ] Seekable proxy media generation
- [ ] Database and object storage reconciliation

Possible providers:

- Amazon S3
- Cloudflare R2
- Google Cloud Storage
- MinIO

Object storage should remain private by default.

## 9. Export Processing at Scale

### Current implementation

Export jobs are persisted in PostgreSQL and processed by a background FFmpeg worker.

### Proposed architecture

- Separate the API server from export workers
- Introduce a durable job queue
- Implement distributed worker leases
- Add job heartbeats and recovery
- Support idempotent export requests
- Introduce retry policies and dead-letter queues
- Add per-user export concurrency limits
- Implement worker autoscaling
- Add CPU, memory and disk resource limits
- Introduce isolated FFmpeg execution environments
- Support hardware-accelerated encoding where appropriate
- Add export prioritization
- Track processing time and infrastructure cost

Possible technologies:

- Redis and BullMQ
- RabbitMQ
- Amazon SQS
- Kubernetes Jobs
- Container-based media processing workers

PostgreSQL-backed jobs can remain sufficient until workload measurements justify additional queue infrastructure.

## 10. Proposed Scalable Architecture

```mermaid
flowchart TD
    U[Web and Mobile Clients]
    CDN[CDN and Frontend Hosting]
    LB[Load Balancer]
    API[Stateless API Instances]
    WS[Signaling Instances]
    REDIS[(Redis)]
    DB[(PostgreSQL)]
    SFU[WebRTC SFU]
    TURN[TURN Servers]
    STORE[(Object Storage)]
    QUEUE[Durable Job Queue]
    WORKERS[Media Processing Workers]
    AI[Optional AI Workers]
    OBS[Observability Platform]

    U --> CDN
    U --> LB
    LB --> API
    LB --> WS
    API --> DB
    API --> REDIS
    WS --> REDIS
    WS --> DB
    U <-->|Real-time Media| SFU
    U <-->|Relay when Required| TURN
    U -->|Presigned Uploads| STORE
    API --> QUEUE
    QUEUE --> WORKERS
    QUEUE --> AI
    STORE --> WORKERS
    STORE --> AI
    WORKERS --> STORE
    WORKERS --> DB
    AI --> DB
    API --> OBS
    WS --> OBS
    WORKERS --> OBS
```

This is a proposed future architecture, not the currently deployed system.

## 11. Database Scaling

- [ ] Connection pooling using PgBouncer
- [ ] Query performance monitoring
- [ ] Index optimization
- [ ] Cursor-based pagination
- [ ] Database backup and restore testing
- [ ] Automated migration validation
- [ ] Read replicas when justified by traffic
- [ ] Event table partitioning when required
- [ ] Data archival policies
- [ ] Reduced transaction lock contention
- [ ] Distributed job ownership

Avoid premature database sharding. Optimize queries and measure actual database bottlenecks first.

## 12. Security and Privacy

- [ ] Short-lived access tokens
- [ ] Secure refresh and recovery tokens
- [ ] Session revocation
- [ ] Authorization testing across rooms and workspaces
- [ ] Short-lived media access URLs
- [ ] Token redaction in logs
- [ ] Production Content Security Policy
- [ ] Distributed rate limiting
- [ ] Abuse prevention
- [ ] Media file validation
- [ ] FFmpeg sandboxing
- [ ] Upload and export resource limits
- [ ] Encryption in transit
- [ ] Encryption at rest
- [ ] Audit logging
- [ ] Participant consent history
- [ ] Data export and deletion
- [ ] Dependency and container security scanning
- [ ] Secret management

## 13. Observability

- [ ] Structured application logging
- [ ] Distributed tracing
- [ ] Error tracking
- [ ] API latency metrics
- [ ] WebSocket connection metrics
- [ ] WebRTC quality metrics
- [ ] Recording failure rates
- [ ] Upload completion rates
- [ ] Export queue depth
- [ ] Export processing duration
- [ ] Worker resource utilization
- [ ] Storage utilization
- [ ] Operational alerts

Possible technologies:

- OpenTelemetry
- Prometheus
- Grafana
- Sentry
- Loki

## 14. Testing and Reliability

- [ ] Two-hour and four-hour recording tests
- [ ] Four-participant cross-device tests
- [ ] Cross-network WebRTC tests
- [ ] TURN relay tests
- [ ] Network interruption and recovery tests
- [ ] Browser crash recovery tests
- [ ] Low-storage tests
- [ ] Upload interruption tests
- [ ] Export worker restart tests
- [ ] Active export cancellation tests
- [ ] Concurrent export tests
- [ ] Cross-room authorization tests
- [ ] Media synchronization accuracy tests
- [ ] Browser compatibility tests
- [ ] Load testing
- [ ] Backup restoration tests

Possible tools:

- Playwright
- Vitest
- k6
- Artillery
- Testcontainers

## 15. Production Deployment

### Initial deployment

- Frontend: Vercel
- Backend: Container-based hosting or VPS
- Database: Managed PostgreSQL
- Media: S3-compatible object storage
- TURN: coturn or managed TURN service
- Export worker: Dedicated container or VM

### Future infrastructure

- [ ] Production Docker images
- [ ] Automated CI/CD
- [ ] Development, staging and production environments
- [ ] Infrastructure as code
- [ ] Rolling deployments
- [ ] Health and readiness probes
- [ ] Graceful shutdown
- [ ] Horizontal autoscaling
- [ ] Multi-region infrastructure when required
- [ ] Disaster recovery procedures
- [ ] Infrastructure cost monitoring

Possible technologies:

- GitHub Actions
- Terraform
- Docker
- AWS ECS
- Kubernetes

## 16. Scaling Strategy

| Stage | Architecture |
| --- | --- |
| Local development | Single API, PostgreSQL, filesystem storage |
| Initial public release | Hosted API, managed PostgreSQL, object storage, TURN |
| Growing usage | Separate workers, distributed queue, Redis, multiple API instances |
| Larger collaborative rooms | SFU-based media infrastructure |
| High traffic | Autoscaling, CDN, regional infrastructure and database optimization |

These stages are architectural options rather than guaranteed capacity estimates.

Scaling decisions should be based on measured concurrent rooms, upload throughput, media processing demand, storage usage and infrastructure cost.

## 17. Potential Business Features

- [ ] Free and paid plans
- [ ] Recording duration limits
- [ ] Workspace storage limits
- [ ] Usage-based media processing
- [ ] Team subscriptions
- [ ] Custom branding
- [ ] Billing integration
- [ ] Enterprise access controls

## Engineering Principles

1. Preserve local-first recording.
2. Keep original media independent of edited exports.
3. Require explicit permission for media sharing.
4. Design for recovery from partial failures.
5. Measure bottlenecks before introducing infrastructure.
6. Prefer modular architecture over premature microservices.
7. Scale media processing independently from the API.
8. Prioritize reliability before adding more features.
9. Maintain clear boundaries between implemented and proposed functionality.

## Current Status

The core screen recorder and multi-participant podcast workflow have been implemented.

The project is intentionally paused at this stage. Future development can resume from this roadmap when additional features, production deployment or infrastructure scaling become necessary.
