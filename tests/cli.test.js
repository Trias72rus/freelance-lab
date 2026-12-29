const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cli = require('../reconcile/cli');

test('CLI creates a UTF-8 report and refuses to replace it', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'ledger-test-'));
  const report = path.join(dir,'report.csv');
  t.after(() => {
    if (fs.existsSync(report)) fs.unlinkSync(report);
    fs.rmdirSync(dir);
  });
  const sample = file => path.resolve(__dirname,'../reconcile/examples',file);
  const run = () => cli([sample('invoices.csv'),sample('payments.csv'),report]);
  assert.equal(run(),7);
  const csv = fs.readFileSync(report,'utf8');
  assert.equal(csv.charCodeAt(0),0xfeff);
  assert.equal(csv.split('\r\n').length,8);
  assert.match(csv,/A-115;0,00;8500,00;-8500,00;Нет счёта/);
  assert.throws(run,{code:'EEXIST'});
  assert.equal(fs.readFileSync(report,'utf8'),csv);
});
