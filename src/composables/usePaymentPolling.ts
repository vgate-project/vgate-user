import { apiOrder } from '@/api/order'
import { usePolling } from './usePolling'

export function usePaymentPolling() {
  const { start, stop } = usePolling(3000)
  return (orderId: string, onResult: (status: 'paid' | 'closed') => void) => {
    start(async signal => {
      const { data } = await apiOrder.get(orderId, signal)
      if (signal.aborted || (data.status !== 'paid' && data.status !== 'closed')) return
      stop()
      onResult(data.status)
    }, { timeout: 120000 })
  }
}
