// Prices and quantities use integer hundredths. Round each line before summing.
(function (root) {
  function hundredths(value) {
    const s = String(value).trim();
    if (!/^(?:\d{1,10}|\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,3})(?:[.,]\d{1,2})?$/.test(s))
      throw new Error('Нужно число от 0 до 9 999 999 999,99 с точностью до сотых');
    const [whole, fraction = ''] = s.replace(/\s/g, '').split(/[.,]/);
    if (whole.length > 10) throw new Error('Слишком большое число');
    return Number(whole + fraction.padEnd(2, '0'));
  }

  function scaled(a, b, divisor) {
    const n = (BigInt(a) * BigInt(b) + BigInt(divisor / 2)) / BigInt(divisor);
    if (n > 999999999999n) throw new Error('Сумма превышает лимит');
    return Number(n);
  }

  function quote(items, discount) {
    const rate = hundredths(discount);
    if (rate > 10000) throw new Error('Скидка не может превышать 100%');
    const lines = items.map(({qty, price}) => {
      const count = hundredths(qty);
      if (!count) throw new Error('Количество должно быть больше нуля');
      return scaled(count, hundredths(price), 100);
    });
    const subtotal = lines.reduce((a, b) => a + b, 0);
    if (subtotal > 999999999999) throw new Error('Сумма превышает лимит');
    const saving = scaled(subtotal, rate, 10000);
    return {lines, subtotal, saving, total: subtotal - saving};
  }

  const formatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', minimumFractionDigits: 2
  });
  const api = {hundredths, quote, rub: n => formatter.format(n / 100)};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Money = api;
})(globalThis);
