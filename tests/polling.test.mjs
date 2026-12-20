import test from 'node:test'
import assert from 'node:assert/strict'
import { effectScope } from 'vue'
import { usePolling } from '../src/composables/usePolling.ts'

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  const scope = effectScope()
  t.after(() => {
    scope.stop()
    delete globalThis.document
  })
  const poll = scope.run(() => usePolling(100))
  return { ...poll, scope, tick: async ms => { t.mock.timers.tick(ms); await Promise.resolve() } }
}

test('a replaced session cannot expire the current session', async t => {
  const { start, tick, scope } = setup(t)
  let first, second, calls = 0
  start(async signal => { first = signal }, { immediate: true, timeout: 200 })
  await tick(50)
  start(async signal => { second = signal; calls++ }, { timeout: 400 })
  assert.equal(first.aborted, true)
  await tick(100)
  await tick(100)
  assert.equal(calls, 2)
  assert.equal(second.aborted, false)
  scope.stop()
  assert.equal(second.aborted, true)
  await tick(1000)
  assert.equal(calls, 2)
})

test('hidden pages pause and resume without overlapping a slow request', async t => {
  const { start, tick } = setup(t)
  let calls = 0
  const slow = Promise.withResolvers()
  start(async () => { calls++; await slow.promise })
  const hide = hidden => {
    document.hidden = hidden
    document.dispatchEvent(new Event('visibilitychange'))
  }
  hide(true)
  await tick(500)
  assert.equal(calls, 0)
  hide(false)
  await tick(500)
  hide(true)
  hide(false)
  assert.equal(calls, 1)
  slow.resolve()
  await tick(0)
  await tick(100)
  assert.equal(calls, 2)
})

test('errors back off, success resets delay, deadline cancels polling', async t => {
  const { start, tick } = setup(t)
  let calls = 0, expired = 0
  start(async () => { if (++calls === 1) throw Error() }, {
    timeout: 450, onTimeout: () => expired++,
  })
  await tick(100)
  await tick(199)
  assert.equal(calls, 1)
  await tick(1)
  await tick(100)
  assert.equal(calls, 3)
  await tick(50)
  await tick(500)
  assert.deepEqual([calls, expired], [3, 1])
})
