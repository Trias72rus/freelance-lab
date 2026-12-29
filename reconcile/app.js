'use strict';
const $ = id => document.getElementById(id);
const sample = [
  'invoice;amount\nA-107;24700\nA-108;18600\nA-109;35200\nA-110;12000\nA-111;9680,50\nA-112;5400',
  'payment_id;invoice;amount\nP-08;A-107;24700\nP-09;A-108;5000\nP-10;A-108;3600\nP-11;A-110;14000\nP-12;A-111;9680,50\nP-13;A-112;5400\nP-14;A-115;8500'
];
const labels = {debt:'К получению',due:'Выставлено',received:'Поступило',excess:'Переплата',unassigned:'Без счёта'};
let rows = [], filtered = [], page = 0;
const size = 25;
for (const [value,name] of Object.entries(Ledger.labels)) $('status').add(new Option(name,value));

function render() {
  $('rows').replaceChildren();
  for (const row of filtered.slice(page*size,(page+1)*size)) {
    const tr = $('rows').insertRow();
    tr.insertCell().textContent = row.id;
    for (const field of ['due','received','balance']) tr.insertCell().textContent = Money.rub(row[field]);
    const tag = document.createElement('span');
    tag.className = row.status;
    tag.textContent = Ledger.labels[row.status];
    tr.insertCell().append(tag);
  }
  $('count').textContent = filtered.length
    ? (page*size+1) + '–' + Math.min(filtered.length,(page+1)*size) + ' из ' + filtered.length
    : 'Нет подходящих строк';
  $('prev').hidden = $('next').hidden = filtered.length <= size;
  $('prev').disabled = page === 0;
  $('next').disabled = (page+1)*size >= filtered.length;
  $('export').disabled = !filtered.length;
}
function filter() {
  const q = $('search').value.toLowerCase().trim();
  const s = $('status').value;
  filtered = rows.filter(r => r.id.toLowerCase().includes(q) &&
    (!s || (s === 'problem' ? r.status !== 'paid' : r.status === s)));
  page = 0;
  render();
}
function toggle(open) {
  $('upload').hidden = !open;
  $('import').setAttribute('aria-expanded',String(open));
}
function load(data,name) {
  const result = Ledger.reconcile(...data);
  rows = result.rows;
  $('source').textContent = name;
  $('stats').replaceChildren();
  for (const [key,label] of Object.entries(labels)) {
    const card = document.createElement('div');
    card.textContent = label;
    const value = document.createElement('b');
    value.textContent = Money.rub(result.totals[key]);
    card.append(value);
    $('stats').append(card);
  }
  $('search').value = $('status').value = $('error').textContent = '';
  $('upload').reset();
  toggle(false);
  filter();
}
$('demo').onclick = () => load(sample,'Демонстрационные данные');
$('import').onclick = () => toggle($('upload').hidden);
$('upload').onsubmit = async event => {
  event.preventDefault();
  $('submit').disabled = true;
  try {
    const files = ['invoices','payments'].map(id => $(id).files[0]);
    if (files.some(f => f.size > 2000000)) throw new Error('Файл больше 2 МБ');
    const data = await Promise.all(files.map(async f =>
      new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())));
    load(data,files.map(f=>f.name).join(' + '));
  } catch (e) {
    $('error').textContent = (e instanceof TypeError ? 'Проверьте кодировку UTF-8' : e.message) +
      '. Сохранён предыдущий отчёт.';
  } finally { $('submit').disabled = false; }
};
$('search').oninput = $('status').onchange = filter;
$('prev').onclick = () => { page--; render(); };
$('next').onclick = () => { page++; render(); };
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([Ledger.csv(filtered)],{type:'text/csv;charset=utf-8'}));
  a.download = 'reconciliation.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href),30000);
};
$('demo').click();
