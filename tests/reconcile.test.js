const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {reconcile,csv} = require('../reconcile/core');
const invoices = '\uFEFFinvoice;amount\r\n';
const payments = 'payment_id;invoice;amount\n';

test('sample covers five statuses and separates unallocated funds', () => {
  const read = name => fs.readFileSync(path.join(__dirname,'../reconcile/examples',name+'.csv'),'utf8');
  const {rows,totals} = reconcile(read('invoices'),read('payments'));
  assert.deepEqual(rows.map(x=>x.status),['paid','partial','open','over','paid','paid','unknown']);
  assert.deepEqual(totals,{due:10558050,received:7088050,debt:4520000,excess:200000,unassigned:850000});
  assert.match(csv(rows),/A-108;18600,00;8600,00;10000,00;Частично/);
});
test('preserves leading zeros and sums fractional payments', () => {
  const {rows} = reconcile(invoices+'"001";0,30',payments+'1;001;0.1\n2;001;0.20');
  assert.equal(rows[0].id,'001');
  assert.equal(rows[0].status,'paid');
});
test('duplicate payment or invoice is a blocking error', () => {
  assert.throws(()=>reconcile(invoices+'a;1\na;2',payments),/строка 3/);
  assert.throws(()=>reconcile(invoices,payments+'a;1;2\na;2;3'),/повторный ID/);
});
test('blocks unsafe spreadsheet IDs and invalid amounts', () => {
  for (const row of ['=1+1;2','-1;50','@b;2','a;0','a;-2','a;1,001','a;1;2'])
    assert.throws(()=>reconcile(invoices+row,payments),/строка 2/);
});
test('header-only files are allowed but missing headers are not', () => {
  assert.equal(reconcile(invoices,payments).rows.length,0);
  assert.throws(()=>reconcile('',payments),/заголовок/);
});
test('rejects totals over the limit', () => {
  assert.throws(()=>reconcile(invoices+'a;9999999999\nb;1',payments),/лимит/);
});
