export type OrderPermissionContext = {
  side: 'buyer' | 'seller'
  status: string
  paymentStatus: string
  role: string | null | undefined
}

const PAYMENT_ELIGIBLE_STATUSES = new Set([
  'accepted',
  'processing',
  'ready_for_dispatch',
  'dispatched',
  'delivered',
])

const BUYER_FINANCE_ROLES = new Set(['owner', 'admin', 'finance'])
const BUYER_PROCUREMENT_ROLES = new Set(['owner', 'admin', 'procurement'])

export function canRecordDemoPayment(context: OrderPermissionContext): boolean {
  return context.side === 'buyer'
    && context.paymentStatus !== 'paid'
    && PAYMENT_ELIGIBLE_STATUSES.has(context.status)
    && BUYER_FINANCE_ROLES.has(context.role ?? '')
}

export function canCancelOrder(context: OrderPermissionContext): boolean {
  return context.side === 'buyer'
    && context.paymentStatus !== 'paid'
    && (context.status === 'submitted' || context.status === 'accepted')
    && BUYER_PROCUREMENT_ROLES.has(context.role ?? '')
}
