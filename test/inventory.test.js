'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('REGRESSION: exact sellable quantity can be bought and cancel restores stock once', () => {
  const product = {
    id: 8,
    sku: 'TEA-008',
    name: 'Tea',
    hsn: '0902',
    price: 12,
    stock: 1,
    reserved: 0
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  }];
  const db = {
    products: [product],
    orders: [{
      id: 1002,
      status: 'pending',
      paymentMode: 'cash',
      items,
      total: 12
    }]
  };

  const canSellLastUnit = inventory.check(db.products, items);
  const cannotSellMoreThanSellable = inventory.check(db.products, [items[0], items[0]]);
  const before = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const cancelResult = orders.cancel(db, 1002, 'regression test');
  const afterCancel = { stock: product.stock, reserved: product.reserved };
  const repeatCancel = orders.cancel(db, 1002, 'repeat regression test');
  const afterRepeatCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual({
    canSellLastUnit: canSellLastUnit.ok,
    cannotSellMoreThanSellable: cannotSellMoreThanSellable.ok,
    before,
    afterReserve,
    cancelled: cancelResult.ok,
    afterCancel,
    repeatCancel: repeatCancel.ok,
    afterRepeatCancel
  }, {
    canSellLastUnit: true,
    cannotSellMoreThanSellable: false,
    before: { stock: 1, reserved: 0 },
    afterReserve: { stock: 0, reserved: 0 },
    cancelled: true,
    afterCancel: { stock: 1, reserved: 0 },
    repeatCancel: false,
    afterRepeatCancel: { stock: 1, reserved: 0 }
  });
});

test('inventory.check allows exact sellable quantity, rejects excess, and accepts direct qty zero', () => {
  const products = [{ id: 1, name: 'Tea', stock: 1, reserved: 0 }];

  const qty1 = inventory.check(products, [{ id: 1, qty: 1 }]);
  const qty2 = inventory.check(products, [{ id: 1, qty: 2 }]);
  const qty0 = inventory.check(products, [{ id: 1, qty: 0 }]);

  assert.deepEqual(qty1, { ok: true });
  assert.deepEqual(qty2, { ok: false, msg: 'Tea is out of stock (1 sellable available)' });
  assert.deepEqual(qty0, { ok: true });
});

test('inventory.check allows the remaining unit when stock is 4 and reserved is 3', () => {
  const products = [{ id: 1, name: 'Tea', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('cancelling a pending order restores reserved stock quantity exactly once', () => {
  const product = {
    id: 7,
    sku: 'TEA-007',
    name: 'Tea',
    hsn: '0902',
    price: 12,
    stock: 5,
    reserved: 2
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 1
  }];
  const order = {
    id: 1001,
    status: 'pending',
    paymentMode: 'cash',
    items,
    total: 12
  };
  const db = { products: [product], orders: [order] };
  const beforeOrder = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, order.items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };

  const result = orders.cancel(db, order.id, 'characterization test');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.equal(result.ok, true);
  assert.equal(order.status, 'cancelled');
  assert.deepEqual(beforeOrder, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 4, reserved: 2 });
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
  const repeatedCancel = orders.cancel(db, order.id, 'repeat characterization test');
  assert.equal(repeatedCancel.ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
});
