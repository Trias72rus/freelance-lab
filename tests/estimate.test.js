const test = require('node:test');
const assert = require('node:assert/strict');
const {hundredths,quote} = require('../shared/money');

test('decimal comma and grouped thousands', () => {
  assert.equal(hundredths('1 234,5'),123450);
  assert.equal(hundredths('0.01'),1);
});
test('reject bad grouping, exponents, sub-cent inputs and negatives', () => {
  for (const s of ['1 2','1e2','0.001','-1','', '10000000000']) assert.throws(() => hundredths(s));
});
test('round half up on each line, then discount once', () => {
  assert.deepEqual(quote([{qty:'0.5',price:'0.01'},{qty:'1',price:'1.00'}],'50'),
    {lines:[1,100],subtotal:101,saving:51,total:50});
});
test('validate item and discount boundaries', () => {
  const items = [{qty:'1',price:'100'}];
  assert.equal(quote(items,'100').total,0);
  assert.throws(() => quote(items,'100.01'));
  assert.throws(() => quote([{qty:'0',price:'5'}],'0'));
  assert.throws(() => quote([{qty:'9999999999',price:'20'}],'0'));
});
