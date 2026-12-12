import { spawn } from 'node:child_process'
import { env } from '../../config/env.js'

interface ProcessOptions {
  signal?: AbortSignal
  timeoutMs?: number
  onProgress?: (line: string) => void
}

export async function runMediaProcess(
  executable: string,
  args: string[],
  options: ProcessOptions = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new Error('Export cancelled'))
      return
    }

    const child = spawn(executable, args, {
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''
    let pending = ''
    let failure: Error | undefined

    function terminate(error: Error) {
      failure ??= error
      child.kill('SIGKILL')
    }

    const timeout = setTimeout(() => {
      terminate(new Error('Media processing timed out'))
    }, options.timeoutMs ?? env.EXPORT_TIMEOUT_MS)

    const abort = () => {
      terminate(new Error('Export cancelled'))
    }

    options.signal?.addEventListener('abort', abort, { once: true })

    function cleanup() {
      clearTimeout(timeout)
      options.signal?.removeEventListener('abort', abort)
    }

    child.stdout.setEncoding('utf8')

    child.stdout.on('data', (data: string) => {
      if (!options.onProgress) {
        stdout += data

        if (stdout.length > 4 * 1024 * 1024) {
          terminate(new Error('Media process output limit exceeded'))
        }

        return
      }

      pending += data

      const lines = pending.split(/\r?\n/)
      pending = lines.pop() ?? ''

      for (const line of lines) {
        options.onProgress(line)
      }

      if (pending.length > 65536) {
        terminate(new Error('Invalid media progress output'))
      }
    })

    child.stderr.setEncoding('utf8')

    child.stderr.on('data', (data: string) => {
      stderr = (stderr + data).slice(-16384)
    })

    child.once('error', error => {
      cleanup()
      reject(error)
    })

    child.once('close', code => {
      cleanup()

      if (failure) {
        reject(failure)
      } else if (code === 0) {
        resolve(stdout)
      } else {
        console.error('[Media process]', stderr)
        reject(new Error(`Media processing failed (${code})`))
      }
    })
  })
}
