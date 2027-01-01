// Page is the generic paginated-list envelope returned by list endpoints.
export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}
