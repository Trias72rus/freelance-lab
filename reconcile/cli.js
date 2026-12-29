'use strict';
const fs = require('node:fs');
const {reconcile,csv} = require('./core');
function run(args) {
  const [invoices, payments, output] = args;
  if (!invoices || !payments || !output || args.length !== 3)
    throw new Error('node reconcile/cli.js invoices.csv payments.csv output.csv');
  const read = path => new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(path));
  const result = reconcile(read(invoices),read(payments));
  fs.writeFileSync(output, csv(result.rows), {flag:'wx'});
  return result.rows.length;
}
module.exports = run;
if (require.main === module) {
  try { console.log('Строк в отчёте: ' + run(process.argv.slice(2))); }
  catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
