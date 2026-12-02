import { describe, expect, it } from 'vitest'
import { canCancelOrder, canRecordDemoPayment } from './order-permissions'

describe('canRecordDemoPayment', () => {
  it('allows a buyer finance user to record payment after supplier acceptance', () => {
    expect(canRecordDemoPayment({
      side: 'buyer', status: 'accepted', paymentStatus: 'unpaid', role: 'finance',
    })).toBe(true)
  })

  it('does not allow payment before the supplier accepts the order', () => {
    expect(canRecordDemoPayment({
      side: 'buyer', status: 'submitted', paymentStatus: 'unpaid', role: 'finance',
    })).toBe(false)
  })

  it('does not allow a second payment after an order is paid', () => {
    expect(canRecordDemoPayment({
      side: 'buyer', status: 'delivered', paymentStatus: 'paid', role: 'finance',
    })).toBe(false)
  })

  it('does not allow a seller or a non-finance buyer role to record payment', () => {
    expect(canRecordDemoPayment({
      side: 'seller', status: 'accepted', paymentStatus: 'unpaid', role: 'finance',
    })).toBe(false)
    expect(canRecordDemoPayment({
      side: 'buyer', status: 'accepted', paymentStatus: 'unpaid', role: 'procurement',
    })).toBe(false)
  })
})

describe('canCancelOrder', () => {
  it('allows a buyer procurement user to cancel an unpaid submitted order', () => {
    expect(canCancelOrder({
      side: 'buyer', status: 'submitted', paymentStatus: 'unpaid', role: 'procurement',
    })).toBe(true)
  })

  it('allows a buyer admin to cancel an unpaid accepted order', () => {
    expect(canCancelOrder({
      side: 'buyer', status: 'accepted', paymentStatus: 'failed', role: 'admin',
    })).toBe(true)
  })

  it('does not allow cancellation after processing or after payment', () => {
    expect(canCancelOrder({
      side: 'buyer', status: 'processing', paymentStatus: 'unpaid', role: 'owner',
    })).toBe(false)
    expect(canCancelOrder({
      side: 'buyer', status: 'accepted', paymentStatus: 'paid', role: 'owner',
    })).toBe(false)
  })

  it('does not allow a seller or a viewer to cancel a buyer order', () => {
    expect(canCancelOrder({
      side: 'seller', status: 'submitted', paymentStatus: 'unpaid', role: 'owner',
    })).toBe(false)
    expect(canCancelOrder({
      side: 'buyer', status: 'submitted', paymentStatus: 'unpaid', role: 'viewer',
    })).toBe(false)
  })
})
