'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var orders = require('../lib/orders');
var ledger = require('../lib/ledger');

test('CURRENT BEHAVIOUR: inventory can sell the last available unit and cancellation restores it', function () {
  var products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];
  var item = [{ id: 1, qty: 1 }];
  assert.deepEqual(inventory.check(products, item), { ok: true });
  inventory.reserve(products, item);
  assert.equal(products[0].stock, 0);
  inventory.release(products, item);
  assert.equal(products[0].stock, 1);
});

test('Issue #1: invoice GST, coupon discount, and total match billed order pricing', function () {
  var items = [
    { id: 1, name: 'Rice', sku: 'R1', hsn: '1006', price: 640, qty: 1 },
    { id: 2, name: 'Tea', sku: 'T1', hsn: '0902', price: 400, qty: 1 }
  ];
  var billed = pricing.computeTotals(items, 'SAVE10');
  var result = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10', total: billed.total });
  assert.equal(result.subtotal, billed.subtotal);
  assert.equal(result.discount, billed.discount);
  assert.equal(result.tax, billed.tax);
  assert.equal(result.total, billed.total);
  assert.equal(result.cgst + result.sgst, result.tax);
  assert.deepEqual(result.rows.map(function (row) { return row.lineTax; }), billed.lines.map(function (line) { return line.tax; }));
});

test('Issue #2: selling exactly the sellable stock remains allowed with reserved units', function () {
  var products = [{ id: 1, name: 'Dal', stock: 5, reserved: 2 }];
  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 3 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 4 }]).ok, false);
});

test('Issue #3: order history sorts and filters Indian and picker dates chronologically', function () {
  var db = { orders: [
    { id: 1, date: '02/01/2024' },
    { id: 2, date: '15/12/2023' },
    { id: 3, date: '10/02/2024' },
    { id: 4, date: '2024-01-20' }
  ] };
  assert.deepEqual(orders.list(db).map(function (o) { return o.id; }), [3, 4, 1, 2]);
  assert.deepEqual(orders.list(db, { from: '2024-01-01', to: '31/01/2024' }).map(function (o) { return o.id; }), [4, 1]);
});

test('Issue #3: string settlement amounts update Khata balance numerically', function () {
  var db = { customers: [{ id: 7, name: 'Asha', openingBalance: 10, totalBilled: 100, totalSettled: 20 }], nextSettlementId: 1 };
  var result = ledger.recordSettlement(db, 7, '25.50', 'cash');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 45.5);
  assert.equal(result.customer.balance, 64.5);
  assert.equal(result.settlement.amount, 25.5);
});

test('Issue #3: invalid, infinite, and nonpositive settlements leave Khata unchanged', function () {
  var db = { customers: [{ id: 7, name: 'Asha', totalBilled: 100, totalSettled: 20 }], nextSettlementId: 1 };
  [0, -1, 'nope', Infinity].forEach(function (amount) {
    assert.equal(ledger.recordSettlement(db, 7, amount).ok, false);
  });
  assert.equal(db.customers[0].totalSettled, 20);
  assert.equal(db.settlements, undefined);
  assert.equal(db.nextSettlementId, 1);
});
