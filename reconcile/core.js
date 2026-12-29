(function(root) {
  'use strict';
  const money = typeof module !== 'undefined' ? require('../shared/money') : root.Money;
  const labels = {
    paid:'Оплачен', partial:'Частично', open:'Без оплаты',
    over:'Переплата', unknown:'Нет счёта'
  };
  // Only short identifiers and amounts are supported. No multiline fields.
  function read(text, payments) {
    const name = payments ? 'Платежи' : 'Счета';
    const header = payments ? 'payment_id;invoice;amount' : 'invoice;amount';
    const lines = text.replace(/^\uFEFF/,'').split(/\r\n?|\n/);
    function cells(line) {
      return line.split(';').map(v => v.trim().replace(/^"([^"]*)"$/,'$1').trim());
    }
    if (cells(lines.shift()).join(';').toLowerCase() !== header)
      throw new Error(name + ': нужен заголовок ' + header);
    const seen = new Set();
    const entries = [];
    lines.forEach((line,i) => {
      if (!line.trim()) return;
      const fields = cells(line);
      const error = msg => { throw new Error(name + ', строка ' + (i+2) + ': ' + msg); };
      if (fields.length !== (payments ? 3 : 2)) error('проверьте число колонок');
      const value = fields.pop();
      if (fields.some(id => !/^[\p{L}\d][\p{L}\d_.\/-]{0,63}$/u.test(id)))
        error('недопустимый идентификатор');
      if (seen.has(fields[0])) error('повторный ID ' + fields[0]);
      seen.add(fields[0]);
      let amount;
      try { amount = money.hundredths(value); } catch (e) { error(e.message); }
      if (!amount) error('сумма должна быть положительной');
      entries.push({id: fields.at(-1), amount});
    });
    return entries;
  }
  function reconcile(invoices, payments) {
    const accounts = new Map();
    const totals = {due:0, received:0, debt:0, excess:0, unassigned:0};
    for (const {id,amount} of read(invoices,false)) {
      accounts.set(id,{id,due:amount,received:0});
      totals.due += amount;
    }
    for (const {id,amount} of read(payments,true)) {
      if (!accounts.has(id)) accounts.set(id,{id,due:0,received:0});
      accounts.get(id).received += amount;
      totals.received += amount;
    }
    if (Math.max(totals.due,totals.received)>999999999999)
      throw new Error('Общий лимит на файл — 9 999 999 999,99 ₽');
    const rows = [...accounts.values()].map(item => {
      const {due,received} = item;
      const balance = due - received;
      const status = !due ? 'unknown' : !received ? 'open' : balance > 0 ? 'partial'
        : balance < 0 ? 'over' : 'paid';
      if (!due) totals.unassigned += received;
      else if (balance > 0) totals.debt += balance;
      else totals.excess -= balance;
      return {...item, balance, status};
    });
    return {rows,totals};
  }
  function csv(rows) {
    const decimal = n => (n/100).toFixed(2).replace('.',',');
    return '\uFEFFСчёт;Выставлено;Получено;Остаток;Статус\r\n' +
      rows.map(r => [r.id,decimal(r.due),decimal(r.received),decimal(r.balance),
        labels[r.status]].join(';')).join('\r\n');
  }
  const api = {labels,reconcile,csv};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Ledger = api;
})(globalThis);
