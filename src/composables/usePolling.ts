import { onScopeDispose } from 'vue'

type Task = (signal: AbortSignal) => Promise<unknown>
type Options = { immediate?: boolean; timeout?: number; onTimeout?: () => void }

// One active session per caller. A replaced task cannot schedule another tick.
export function usePolling(interval: number) {
  let cancel: (() => void) | undefined
  let disposed = false

  function stop() {
    cancel?.()
    cancel = undefined
  }

  function start(task: Task, options: Options = {}) {
    stop()
    if (disposed) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout> | undefined
    let deadline: ReturnType<typeof setTimeout> | undefined
    let running = false
    let delay = interval

    async function tick() {
      if (running || signal.aborted || document.hidden) return
      running = true
      try {
        await task(signal)
        delay = interval
      } catch {
        delay = Math.min(delay * 2, interval * 8)
      } finally {
        running = false
        if (!signal.aborted && !document.hidden) timer = setTimeout(tick, delay)
      }
    }

    function visibility() {
      clearTimeout(timer)
      if (!document.hidden) void tick()
    }

    cancel = () => {
      clearTimeout(timer)
      clearTimeout(deadline)
      document.removeEventListener('visibilitychange', visibility)
      controller.abort()
    }
    document.addEventListener('visibilitychange', visibility)
    if (options.timeout) {
      deadline = setTimeout(() => {
        stop()
        options.onTimeout?.()
      }, options.timeout)
    }
    if (options.immediate) void tick()
    else if (!document.hidden) timer = setTimeout(tick, interval)
  }

  onScopeDispose(() => {
    disposed = true
    stop()
  })
  return { start, stop }
}
