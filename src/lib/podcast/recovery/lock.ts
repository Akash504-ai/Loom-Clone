export function recordingLockName(trackId: string) {
  return 'recly-podcast-track:' + trackId
}

export async function acquireRecordingLock(
  trackId: string,
): Promise<() => void> {
  if (!navigator.locks) {
    throw new Error('This browser does not support recording locks.')
  }

  return new Promise((resolve, reject) => {
    void navigator.locks.request(
      recordingLockName(trackId),
      { mode: 'exclusive', ifAvailable: true },
      async lock => {
        if (!lock) {
          reject(new Error('Recording is active in another tab.'))
          return
        }

        await new Promise<void>(release => {
          resolve(release)
        })
      },
    ).catch(reject)
  })
}
