const test = require('node:test')
const assert = require('node:assert/strict')
const { lineTotal, unitPrice, itemRefundAmount } = require('./orderPayload')

test('lineTotal multiplies unit price by quantity, rounded to cents', () => {
  assert.equal(lineTotal('12.50', '3'), 37.5)
  assert.equal(lineTotal('0.333', 3), 1)
  assert.equal(lineTotal(3.3333, 3), 10)
})

test('lineTotal accepts a zero unit price', () => {
  assert.equal(lineTotal('0', 2), 0)
})

test('lineTotal refuses empty, non-numeric and negative unit prices', () => {
  assert.equal(lineTotal('', 2), null)
  assert.equal(lineTotal(null, 2), null)
  assert.equal(lineTotal('abc', 2), null)
  assert.equal(lineTotal('-1', 2), null)
})

test('lineTotal refuses a quantity below 1 or missing', () => {
  assert.equal(lineTotal('5', ''), null)
  assert.equal(lineTotal('5', 0), null)
  assert.equal(lineTotal('5', -2), null)
})

test('unitPrice derives the unit price from a stored line total', () => {
  assert.equal(unitPrice('37.50', 3), 12.5)
  assert.equal(unitPrice(10, 3), 3.3333)
  assert.equal(unitPrice(0, 2), 0)
})

test('unitPrice round-trips through lineTotal without changing the line total', () => {
  assert.equal(lineTotal(unitPrice(10, 3), 3), 10)
  assert.equal(lineTotal(unitPrice('19.99', 7), 7), 19.99)
})

test('unitPrice is empty when the line total or quantity is unusable', () => {
  assert.equal(unitPrice('', 3), '')
  assert.equal(unitPrice(10, 0), '')
})

test('itemRefundAmount is the unit share when there is no discount', () => {
  const items = [{ price: '30.00', quantity: 3 }, { price: '70.00', quantity: 1 }]
  assert.equal(itemRefundAmount(items[0], 2, items, null), 20)
})

test('itemRefundAmount spreads the order discount proportionally', () => {
  const items = [{ price: '30.00', quantity: 3 }, { price: '70.00', quantity: 1 }]
  assert.equal(itemRefundAmount(items[0], 2, items, '10.00'), 18)
  assert.equal(itemRefundAmount(items[0], 1, items, 3.33), 9.67)
})

test('itemRefundAmount is 0 for an unusable quantity or an empty order', () => {
  const items = [{ price: '30.00', quantity: 3 }]
  assert.equal(itemRefundAmount(items[0], 0, items, 0), 0)
  assert.equal(itemRefundAmount(items[0], NaN, items, 0), 0)
  assert.equal(itemRefundAmount({ price: 0, quantity: 0 }, 1, [], 0), 0)
})
