'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function line(id, sku, name, hsn, price, qty, gstRate) {
  return { id, sku, name, hsn, price, qty, gstRate };
}

function assertCurrentFigures(order, expectedInvoice, expectedBilled) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const billedFigures = pricing.computeTotals(order.items, order.coupon);

  assert.deepEqual(invoiceFigures, expectedInvoice);
  assert.deepEqual({
    subtotal: billedFigures.subtotal,
    discount: billedFigures.discount,
    tax: billedFigures.tax,
    cgst: billedFigures.cgst,
    sgst: billedFigures.sgst,
    total: billedFigures.total
  }, expectedBilled);
}

test('REGRESSION: invoice matches checkout for capped coupon and HSN-only line', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { id: 5, sku: 'OIL-002', name: 'Cold-Pressed Groundnut Oil 5L', hsn: '1508', price: 1120, qty: 2 }
    ]
  };
  const billed = pricing.computeTotals(order.items, order.coupon);
  const figures = invoice.computeInvoiceFigures(order);
  const invoiceSnapshot = {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lines: figures.rows.map(function (row) {
      return { hsn: row.hsn, gstPercent: row.gstPercent, gross: row.line, tax: row.lineTax };
    })
  };
  const billedSnapshot = {
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    cgst: billed.cgst,
    sgst: billed.sgst,
    total: billed.total,
    lines: billed.lines.map(function (line) {
      return { hsn: line.hsn, gstPercent: line.gstPercent, gross: line.gross, tax: line.tax };
    })
  };

  assert.deepEqual(billedSnapshot, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    lines: [{ hsn: '1508', gstPercent: 5, gross: 2240, tax: 104.5 }]
  });
  assert.deepEqual(invoiceSnapshot, billedSnapshot);
});

test('CURRENT BEHAVIOUR: order #1001 mixed 5% and 12% lines without a coupon', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      line(2, 'GRN-002', 'Unpolished Toor Dal 1kg', '0713', 165, 2, 5),
      line(6, 'DRY-001', 'A2 Gir Cow Ghee 500ml', '0405', 450, 2, 12)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 1230,
    discount: 0,
    tax: 124.5,
    cgst: 62.25,
    sgst: 62.25,
    total: 1354.5,
    rows: [
      { name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', qty: 2, price: 165, gstPercent: 5, line: 330, lineTax: 16.5 },
      { name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', qty: 2, price: 450, gstPercent: 12, line: 900, lineTax: 108 }
    ]
  }, {
    subtotal: 1230,
    discount: 0,
    tax: 124.5,
    cgst: 62.25,
    sgst: 62.25,
    total: 1354.5
  });
});

test('invoice matches checkout for order #1002 with SAVE10', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      line(1, 'GRN-001', 'Indrayani Basmati Rice 5kg', '1006', 640, 1, 5),
      line(4, 'OIL-001', 'Cold-Pressed Sunflower Oil 1L', '1512', 190, 2, 5)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9,
    rows: [
      { name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', qty: 1, price: 640, gstPercent: 5, line: 640, lineTax: 28.8 },
      { name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', hsn: '1512', qty: 2, price: 190, gstPercent: 5, line: 380, lineTax: 17.1 }
    ]
  }, {
    subtotal: 1020,
    discount: 102,
    tax: 45.9,
    cgst: 22.95,
    sgst: 22.95,
    total: 963.9
  });
});

test('invoice matches checkout for order #1004 with the SAVE10 cap', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      line(5, 'OIL-002', 'Cold-Pressed Groundnut Oil 5L', '1508', 1120, 2, 5)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5,
    rows: [
      { name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', qty: 2, price: 1120, gstPercent: 5, line: 2240, lineTax: 104.5 }
    ]
  }, {
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    cgst: 52.25,
    sgst: 52.25,
    total: 2194.5
  });
});

test('CURRENT BEHAVIOUR: order #1008 all-18% lines without a coupon match pricing', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      line(8, 'BEV-001', 'Assam CTC Masala Chai 250g', '0902', 140, 1, 18),
      line(12, 'BEV-003', 'Kokum Sherbet Concentrate 750ml', '2106', 180, 2, 18)
    ]
  };

  assertCurrentFigures(order, {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590,
    rows: [
      { name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', qty: 1, price: 140, gstPercent: 18, line: 140, lineTax: 25.2 },
      { name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', hsn: '2106', qty: 2, price: 180, gstPercent: 18, line: 360, lineTax: 64.8 }
    ]
  }, {
    subtotal: 500,
    discount: 0,
    tax: 90,
    cgst: 45,
    sgst: 45,
    total: 590
  });
});
