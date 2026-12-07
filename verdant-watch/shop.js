const $=selector=>document.querySelector(selector);
const money=new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0});
const catalog=$('#catalog-grid'), notice=$('#catalog-notice'), categories=$('#categories');
const cartDialog=$('#cart-dialog'), checkout=$('#checkout'), result=$('#cart-result');
const productDialog=$('#product-dialog'), cookieDialog=$('#cookie-dialog');
const names={retail:'Розница',wholesale:'Опт'};
const preferenceKey='verdant-storage', cartKey='verdant-cart';
const carts={retail:new Map(),wholesale:new Map()};
let mode='retail', category='', min=5, products=[], byId=new Map(), ready=false;
let timeout, finished=false;
const storage={
  read(key){try{return localStorage.getItem(key);}catch{return null;}},
  set(key,value){try{localStorage.setItem(key,value);}catch{}},
  remove(key){try{localStorage.removeItem(key);}catch{}}
};
let preference=storage.read(preferenceKey);
const el=(tag,text,className)=>{
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(className) node.className=className;
  return node;
};
const button=(text,action,className)=>{
  const node=el('button',text,className);
  node.type='button';
  node.addEventListener('click',action);
  return node;
};
const price=item=>item[mode==='wholesale'?'wholesale':'price'];

function saveCart(){
  if(preference!=='keep') return;
  storage.set(cartKey,JSON.stringify({mode,retail:[...carts.retail],wholesale:[...carts.wholesale]}));
}
function restoreSaved(){
  if(preference!=='keep') return;
  try {
    const saved=JSON.parse(storage.read(cartKey));
    if(!saved) return;
    if(Object.hasOwn(names,saved.mode)) mode=saved.mode;
    for(const name of Object.keys(names)){
      if(!Array.isArray(saved[name])) continue;
      for(const row of saved[name]){
        if(!Array.isArray(row)) continue;
        const [id,quantity]=row, stock=byId.get(id)?.stock||0;
        if(stock>0 && Number.isSafeInteger(quantity) && quantity>0) carts[name].set(id,Math.min(stock,quantity,100));
      }
    }
  }catch{}
}
function requestFeedback(message,isError=false){
  result.textContent=message;
  result.hidden=!message;
  result.toggleAttribute('data-error',isError);
}
function toast(message){
  const node=$('#toast');
  node.textContent=message;node.hidden=false;
  clearTimeout(timeout);
  timeout=setTimeout(()=>{node.hidden=true;},2200);
}
function currentPrice(){
  return [...carts[mode]].reduce((sum,[id,n])=>sum+price(byId.get(id))*n,0);
}
function currentCount(){
  return [...carts[mode].values()].reduce((sum,n)=>sum+n,0);
}
function setMode(next){
  mode=next;
  finished=false;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  saveCart();
  paintProducts();
  paintCart();
}
function updateItem(item,delta){
  const cart=carts[mode], current=cart.get(item.id)||0, next=current+delta;
  if(next>Math.min(item.stock,100)){toast('Доступно '+Math.min(item.stock,100)+' шт.');return false;}
  if(next<=0) cart.delete(item.id); else cart.set(item.id,next);
  finished=false;
  requestFeedback('');
  saveCart();
  paintCart();
  return true;
}
function addItem(item){
  if(updateItem(item,1)) toast(item.name+' добавлены в корзину');
}
function productImage(item){
  const photo=el('img');
  photo.src=item.image;
  photo.alt='Часы '+item.name;
  photo.width=510;photo.height=510;
  photo.loading='lazy';
  return photo;
}
function showProduct(item){
  $('#product-name').textContent=item.name;
  const detail=el('div',undefined,'detail');
  const copy=el('div');
  copy.append(el('p',item.description),el('p',item.family+' · '+item.diameter+' · '+item.material),el('p',item.stock>0?'В наличии: '+item.stock+' шт.':'Нет в наличии'),el('strong',money.format(price(item))));
  const control=button('В корзину',()=>{if(updateItem(item,1)){productDialog.close();cartDialog.showModal();}},'button button-primary');
  control.disabled=!item.stock;
  copy.append(control);
  detail.append(productImage(item),copy);
  $('#product-detail').replaceChildren(detail);
  productDialog.showModal();
}
function paintCategories(){
  categories.replaceChildren();
  for(const name of ['',...new Set(products.map(item=>item.family))]){
    const control=button(name||'Все часы',event=>{
      category=name;
      for(const btn of categories.children) btn.setAttribute('aria-pressed',String(btn===event.currentTarget));
      paintProducts();
    });
    control.setAttribute('aria-pressed',String(category===name));
    categories.append(control);
  }
}
function paintProducts(){
  if(!ready) return;
  const query=$('#search').value.toLocaleLowerCase('ru').trim();
  const sort=$('#sort').value;
  const list=products.filter(item=>(!category||item.family===category)&&(!query||[item.name,item.family,item.material,item.description].join(' ').toLocaleLowerCase('ru').includes(query))&&(sort!=='stock'||item.stock>0));
  if(sort==='asc'||sort==='desc') list.sort((a,b)=>(price(a)-price(b))*(sort==='asc'?1:-1));
  catalog.replaceChildren();
  notice.textContent=list.length?(mode==='wholesale'?'Оптовые цены · минимальная партия '+min+' шт.':'Розничные цены · '+list.length+' моделей'):'Модели не найдены. Проверьте поиск и фильтры.';
  for(const item of list){
    const card=el('article',undefined,'card');
    const art=button('',()=>showProduct(item),'card-art');
    art.setAttribute('aria-label','Открыть '+item.name);
    art.append(productImage(item));
    const copy=el('div',undefined,'card-copy');
    const top=el('div',undefined,'card-top');
    top.append(el('span',item.family),el('span',item.stock>0?'В наличии':'Нет в наличии'));
    const title=el('h3');
    title.append(button(item.name,()=>showProduct(item)));
    const specs=el('p',item.diameter+' · '+item.material,'card-spec');
    const bottom=el('div',undefined,'card-bottom');
    const add=button('В корзину',()=>addItem(item),'button button-line');
    add.disabled=!item.stock;
    bottom.append(el('span',money.format(price(item)),'card-price'),add);
    copy.append(top,title,specs,bottom);
    card.append(art,copy);
    catalog.append(card);
  }
}
function paintCart(){
  const cart=carts[mode], list=$('#cart-list');
  const count=currentCount(), total=currentPrice();
  const minimum=mode==='wholesale'?min:1;
  $('#cart-heading').textContent=mode==='wholesale'?'Оптовая заявка':'Корзина';
  $('#cart-count').textContent=count;
  $('#open-cart').setAttribute('aria-label','Корзина, '+count+' шт.');
  $('#cart-total').textContent=money.format(total);
  list.replaceChildren();
  if(!count&&!finished) list.append(el('p','Корзина пока пуста.','notice'));
  for(const [id,n] of cart){
    const item=byId.get(id);
    const row=el('div',undefined,'cart-row');
    const info=el('div');
    info.append(el('strong',item.name),el('small',money.format(price(item))+' за шт.'));
    const controls=el('div',undefined,'quantity');
    const minus=button('−',()=>updateItem(item,-1));
    const plus=button('+',()=>updateItem(item,1));
    minus.setAttribute('aria-label','Убрать одну позицию '+item.name);
    plus.setAttribute('aria-label','Добавить одну позицию '+item.name);
    plus.disabled=n>=Math.min(item.stock,100);
    controls.append(minus,el('output',String(n)),plus);
    row.append(productImage(item),info,controls);
    list.append(row);
  }
  if(count>0&&count<minimum) list.append(el('p','Для оптовой заявки добавьте ещё '+(minimum-count)+' шт.','notice'));
  checkout.hidden=count<minimum;
}
function sendOrder(event){
  event.preventDefault();
  if(currentCount()<(mode==='wholesale'?min:1)) return;
  finished=true;
  requestFeedback('Демо оформлено. Заказ не отправлен.');
}
function paintTicker(copy){
  const wrapper=$('#ticker');
  wrapper.hidden=!copy;
  const track=$('#ticker-track');
  track.replaceChildren();
  if(!copy) return;
  for(let i=0;i<2;i++){
    const group=el('div',undefined,'ticker-set');
    if(i>0) group.setAttribute('aria-hidden','true');
    for(let j=0;j<3;j++){
      const segment=el('span',copy+'   ◆');
      if(j>0) segment.setAttribute('aria-hidden','true');
      group.append(segment);
    }
    track.append(group);
  }
}
$('#ticker-toggle').addEventListener('click',event=>{
  const paused=$('#ticker').classList.toggle('paused');
  event.currentTarget.textContent=paused?'Пуск':'Пауза';
  event.currentTarget.setAttribute('aria-pressed',String(paused));
  event.currentTarget.setAttribute('aria-label',paused?'Возобновить бегущую строку':'Приостановить бегущую строку');
});
document.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>setMode(btn.dataset.mode)));
$('#wholesale-action').addEventListener('click',()=>setMode('wholesale'));
$('#search').addEventListener('input',paintProducts);
$('#sort').addEventListener('change',paintProducts);
$('#open-cart').addEventListener('click',()=>{paintCart();cartDialog.showModal();});
checkout.addEventListener('submit',sendOrder);
document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>btn.closest('dialog').close()));
document.querySelectorAll('[data-cookies]').forEach(btn=>btn.addEventListener('click',()=>cookieDialog.showModal()));
document.querySelectorAll('[data-storage]').forEach(btn=>btn.addEventListener('click',()=>{
  preference=btn.dataset.storage;
  storage.set(preferenceKey,preference);
  if(preference==='keep') saveCart(); else storage.remove(cartKey);
  $('#cookie-note').hidden=true;
  if(cookieDialog.open) cookieDialog.close();
}));
$('#cookie-note').hidden=Boolean(preference);
(async()=>{
  try{
    const response=await fetch('./catalog.json');
    if(!response.ok) throw new Error();
    const data=await response.json();
    products=data.products;
    byId=new Map(products.map(item=>[item.id,item]));
    min=data.minWholesale;
    ready=true;
    restoreSaved();
    paintCategories();
    paintTicker(data.ticker);
    setMode(mode);
  }catch{notice.textContent='Не удалось загрузить каталог. Обновите страницу.';$('#ticker').hidden=true;}
})();
