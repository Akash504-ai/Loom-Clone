# Recly

A local-first, open-source screen recording and video editing application.

Record your screen, microphone and webcam, edit recordings and export videos without uploading them to a server.

## Features

- Screen, microphone and webcam recording
- System audio capture on supported browsers
- Live recording preview
- Pause, resume and countdown
- Local recording library using IndexedDB
- Search, rename, sort and delete recordings
- Video trimming
- MP4 and WebM export
- Browser-based FFmpeg video processing
- Light and dark themes
- Installable Progressive Web App
- Offline application and video editing support
- Persistent storage protection

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- IndexedDB
- FFmpeg WASM
- Workbox
- Vitest
- Playwright

## Getting Started

Clone the repository:

    git clone https://github.com/Akash504-ai/Loom-Clone.git
    cd Loom-Clone
    npm install

Start development:

    npm run dev

Production build:

    npm run build
    npm run preview

## Testing

    npm run lint
    npm test
    npx playwright install chromium
    npm run test:e2e

## Offline Usage

Open the production application while online.

Go to Settings and prepare offline editing to cache the FFmpeg engine.

Once the application and engine are cached, supported recording and editing features can work offline.

## Privacy

Recordings are stored in the browser using IndexedDB.

Video processing runs locally using WebAssembly.

No account or recording upload is required.

## Limitations

- Screen capture requires HTTPS or localhost.
- Screen recording depends on browser and operating system support.
- System audio availability depends on the selected capture source.
- Keyboard shortcuts require the application to be focused.
- Large recordings may consume significant memory.
- Clearing browser data can remove local recordings.
- Offline editing requires the video engine to be cached first.
- Recordings do not automatically sync across devices.

## Version

1.0.0
