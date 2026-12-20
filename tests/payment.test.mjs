import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { effectScope } from 'vue'

test('a late paid response cannot stop the new order or show stale success', async t => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === '@/api/order') {
        return { shortCircuit: true, url: 'data:text/javascript,export const apiOrder = {}' }
      }
      if (specifier === './usePolling') return next('./usePolling.ts', context)
      return next(specifier, context)
    },
  })
  t.after(() => hooks.deregister())
  const { usePaymentPolling } = await import('../src/composables/usePaymentPolling.ts')
  const { apiOrder } = await import('@/api/order')
  globalThis.document = new EventTarget()
  const scope = effectScope()
  t.after(() => { scope.stop(); delete globalThis.document })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const poll = scope.run(usePaymentPolling)
  const first = Promise.withResolvers()
  let calls = 0
  apiOrder.get = id => {
    calls++
    return id === 'first' ? first.promise : Promise.resolve({ data: { status: 'closed' } })
  }
  const results = []
  poll('first', status => results.push(status))
  t.mock.timers.tick(3000)
  poll('second', status => results.push(status))
  first.resolve({ data: { status: 'paid' } })
  await Promise.resolve()
  t.mock.timers.tick(3000)
  await Promise.resolve()
  t.mock.timers.tick(120000)
  assert.deepEqual(results, ['closed'])
  assert.equal(calls, 2)
})
