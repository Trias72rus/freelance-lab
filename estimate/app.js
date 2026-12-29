'use strict';
const $ = id => document.getElementById(id);
const fields = ['vendor','client','number','date','discount','note'];
const key = 'freelance.estimate.v1';
const empty = () => ({title:'', qty:'1', price:'0'});
const today = new Date();
const date = new Date(today - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
const blank = {vendor:'',client:'',number:'001',date,discount:'0',note:'',items:[empty()]};
const demo = {...blank, vendor:'Студия «Контур»',client:'Кофейня «Полдень»',discount:'5',
  note:'Срок выполнения — 10 рабочих дней. В стоимость входят два раунда правок.',
  items:[{title:'Разработка фирменного стиля',qty:'1',price:'24000'},
    {title:'Дизайн меню',qty:'4',price:'1800'},
    {title:'Макет вывески',qty:'1',price:'6500'}]};
let draft = structuredClone(demo);
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && fields.every(k => typeof saved[k] === 'string') &&
      Array.isArray(saved.items) && saved.items.length &&
      saved.items.every(x => ['title','qty','price'].every(k => typeof x[k] === 'string'))) {
    draft = saved;
    $('state').textContent = 'Черновик восстановлен';
  }
} catch { $('state').textContent = 'Не удалось прочитать черновик'; }

function calculate() {
  const cells = $('items').querySelectorAll('strong');
  try {
    const result = Money.quote(draft.items,draft.discount);
    cells.forEach((cell,i) => cell.textContent = Money.rub(result.lines[i]));
    for (const id of ['subtotal','saving','total']) $(id).textContent = Money.rub(result[id]);
    $('error').textContent = '';
    return result;
  } catch (e) {
    $('error').textContent = e.message;
    cells.forEach(cell => cell.textContent = '—');
    for (const id of ['subtotal','saving','total']) $(id).textContent = '—';
  }
}
function change() {
  calculate();
  try {
    localStorage.setItem(key,JSON.stringify(draft));
    $('state').textContent = 'Черновик сохранён в браузере';
  } catch { $('state').textContent = 'Черновик не сохранён'; }
}
function draw() {
  fields.forEach(k => $(k).value = draft[k]);
  $('items').replaceChildren();
  draft.items.forEach((item,i) => {
    const line = $('line').content.firstElementChild.cloneNode(true);
    for (const input of line.querySelectorAll('input')) {
      const field = input.dataset.key;
      input.value = item[field];
      input.oninput = () => { item[field] = input.value; change(); };
    }
    line.querySelector('button').onclick = () => {
      draft.items.splice(i,1);
      if (!draft.items.length) draft.items.push(empty());
      draw();
      change();
    };
    $('items').append(line);
  });
  calculate();
}
fields.forEach(k => $(k).oninput = () => { draft[k] = $(k).value; change(); });
$('add').onclick = () => {
  draft.items.push(empty());
  draw();
  change();
  $('items').lastElementChild.querySelector('input').focus();
};
$('reset').onclick = () => {
  if (!confirm('Заменить текущий черновик пустой сметой?')) return;
  draft = structuredClone(blank);
  draw();
  change();
};
function append(parent, tag, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
function preparePrint() {
  const paper = $('paper');
  paper.replaceChildren();
  const result = calculate();
  if (!result || ['vendor','client','number','date'].some(k => !draft[k].trim()) ||
    draft.items.some(x => !x.title.trim())) {
    if (result) $('error').textContent = 'Заполните реквизиты и названия всех позиций.';
    paper.textContent = $('error').textContent;
    return false;
  }
  append(paper,'h1','Смета № ' + draft.number + ' от ' + draft.date.split('-').reverse().join('.'));
  append(paper,'p','Исполнитель: ' + draft.vendor);
  append(paper,'p','Заказчик: ' + draft.client);
  const table = append(paper,'table');
  const head = append(append(table,'thead'),'tr');
  for (const title of ['Наименование','Кол-во','Цена','Сумма']) append(head,'th',title);
  const body = append(table,'tbody');
  draft.items.forEach((item,i) => {
    const tr = append(body,'tr');
    for (const value of [item.title,item.qty,Money.rub(Money.hundredths(item.price)),Money.rub(result.lines[i])])
      append(tr,'td',value);
  });
  if (result.saving) append(paper,'p','Скидка ' + draft.discount + '%: ' + Money.rub(result.saving));
  append(paper,'h2','Итого: ' + Money.rub(result.total));
  append(paper,'p',draft.note);
  return true;
}
window.onbeforeprint = preparePrint;
$('print').onclick = () => { if (preparePrint()) window.print(); };
draw();
