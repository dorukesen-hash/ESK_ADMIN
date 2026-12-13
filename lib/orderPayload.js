const round2 = (n) => Math.round(n * 100) / 100

// An order item's `price` is the LINE TOTAL server-side; the forms take a
// unit price. Returns null when the input can't be sent (empty, negative...).
function lineTotal(unit, quantity) {
  const u = unit === '' || unit === null || unit === undefined ? NaN : Number(unit)
  const q = parseInt(quantity, 10)
  if (!(u >= 0) || !(q >= 1)) return null
  return round2(u * q)
}

// 4 decimals, not 2: a 10.00 line of 3 must multiply back to 10.00, not 9.99.
function unitPrice(total, quantity) {
  const t = total === '' || total === null || total === undefined ? NaN : Number(total)
  const q = parseInt(quantity, 10)
  if (!(t >= 0) || !(q >= 1)) return ''
  return Math.round((t / q) * 10000) / 10000
}

// Mirrors refundOrderItem in ESK_API: the item's unit share, net of the
// order-level discount spread proportionally over the items subtotal.
function itemRefundAmount(item, qty, items, discountAmount) {
  const itemsSubtotal = (items ?? []).reduce((sum, i) => sum + Number(i.price), 0)
  const q = parseInt(qty, 10)
  if (!(q > 0) || !(item.quantity > 0) || !(itemsSubtotal > 0)) return 0
  const discount = Number(discountAmount) || 0
  return round2(((Number(item.price) / item.quantity) * q * (itemsSubtotal - discount)) / itemsSubtotal)
}

module.exports = { lineTotal, unitPrice, itemRefundAmount }
