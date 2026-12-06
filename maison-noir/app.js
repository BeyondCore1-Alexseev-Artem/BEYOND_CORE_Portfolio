const $=(s,r=document)=>r.querySelector(s);
document.body.classList.add('js-ready');
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.1});
document.querySelectorAll('.reveal').forEach(e=>observer.observe(e));
const services=[['Мужская стрижка',60,3500],['Стрижка и борода',90,5000],['Моделирование бороды',40,2000],['Королевский ритуал',120,7500]];
const menu=$('.menu-button'),nav=$('.header nav');
function closeMenu(){nav.classList.remove('menu-open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Открыть меню')}
menu.onclick=()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',open);nav.classList.toggle('menu-open',open);menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')};
nav.querySelectorAll('a').forEach(e=>e.onclick=closeMenu);
const comparison = $('.compare');
const comparisonRange = $('input[type="range"]', comparison);
function setComparison(value) {
  comparisonRange.value = Math.max(0, Math.min(100, Math.round(value)));
  comparison.style.setProperty('--split', comparisonRange.value + '%');
  comparisonRange.setAttribute('aria-valuetext', 'До: ' + comparisonRange.value + '%');
}
function compareAt(clientX) {
  const box = comparison.getBoundingClientRect();
  setComparison((clientX - box.left) / box.width * 100);
}
let swipe;
comparisonRange.addEventListener('input', () => setComparison(Number(comparisonRange.value)));
comparison.querySelectorAll('[data-compare-value]').forEach(button => {
  button.addEventListener('click', () => setComparison(Number(button.dataset.compareValue)));
});
comparison.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button, input')) return;
  const dragging = event.pointerType === 'mouse';
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging };
  comparison.setPointerCapture(event.pointerId);
  if (dragging) compareAt(event.clientX);
});
comparison.addEventListener('pointermove', event => {
  if (swipe?.id !== event.pointerId) return;
  const dx = Math.abs(event.clientX - swipe.x);
  const dy = Math.abs(event.clientY - swipe.y);
  if (!swipe.dragging && dx >= 6 && dx > dy) swipe.dragging = true;
  if (swipe.dragging) compareAt(event.clientX);
});
comparison.addEventListener('pointerup', event => {
  if (swipe?.id !== event.pointerId) return;
  if (swipe.dragging || Math.hypot(event.clientX - swipe.x, event.clientY - swipe.y) < 6) {
    compareAt(event.clientX);
  }
  swipe = undefined;
});
comparison.addEventListener('lostpointercapture', event => {
  if (swipe?.id === event.pointerId) swipe = undefined;
});
setComparison(Number(comparisonRange.value));
const questions=[['Что хочется обновить?',['Стрижку','Бороду','Весь образ']],['Какой стиль вам ближе?',['Сдержанная классика','Современная текстура','Доверюсь мастеру']],['Сколько времени есть на себя?',['До часа','Около полутора часов','Хочу полный ритуал']]];
let step=0,answers=[],recommended=services[0];
function renderQuiz(){const body=$('#quiz-body');$('#quiz-step').textContent=`0${Math.min(step+1,3)} / 03`;$('#quiz-progress-bar').style.width=Math.min(step+1,3)/3*100+'%';
if(step<3){const q=questions[step];body.innerHTML=`<h3>${q[0]}</h3><div class="quiz-options" role="group" aria-label="${q[0]}">${q[1].map((o,i)=>`<button class="quiz-option ${answers[step]===i?'selected':''}" aria-pressed="${answers[step]===i}" data-option="${i}">${o}</button>`).join('')}</div><div class="quiz-nav"><button class="quiz-back" ${step===0?'disabled':''}><svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-back"></use></svg> Назад</button><button class="quiz-next" ${answers[step]===undefined?'disabled':''}>${step===2?'Мой результат':'Далее'} <span><svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-out"></use></svg></span></button></div>`;body.querySelectorAll('[data-option]').forEach(e=>e.onclick=()=>{answers[step]=Number(e.dataset.option);renderQuiz()});$('.quiz-back',body).onclick=()=>{step--;renderQuiz()};$('.quiz-next',body).onclick=()=>{step++;renderQuiz()};}
else{recommended=answers[2]===2?services[3]:answers[0]===1?services[2]:answers[0]===2?services[1]:services[0];const style=['сдержанную классику','современную текстуру','индивидуальный подбор формы'][answers[1]];body.innerHTML=`<span class="eyebrow" style="color:#52452f">ВАШ ПЕРСОНАЛЬНЫЙ РИТУАЛ</span><h3 style="margin-top:12px">${recommended[0]}</h3><p class="quiz-result">Обсудим ${style} и подберём форму под ваши волосы и привычки.<strong>${recommended[2].toLocaleString('ru-RU')} ₽ <span style="font:12px var(--sans)">/ ${recommended[1]} мин</span></strong>${answers[0]===2&&answers[2]===0?'Для комплексной услуги понадобится больше часа. Мастер поможет выбрать удобное время.':'Рекомендация предварительная — финальный образ выберете вместе с мастером.'}</p><button class="gold-button" id="quiz-book">Выбрать время <span><svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-out"></use></svg></span></button><button class="quiz-reset">Пройти ещё раз <svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-reset"></use></svg></button>`;$('#quiz-book').onclick=()=>openBooking(recommended[0]);$('.quiz-reset').onclick=()=>{step=0;answers=[];renderQuiz()}}}
renderQuiz();
const dialog=$('#booking'),content=$('#booking-content'),form=$('#booking-form');
if(!form.elements.time){const label=document.createElement('label');label.innerHTML='Время визита<select name="time"><option>10:00</option><option>11:30</option><option>13:00</option><option>14:30</option><option>16:00</option><option>17:30</option><option>19:00</option></select>';(form.querySelector('.consent')||form.querySelector('button')).before(label)}
const localDate=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Moscow'});form.elements.date.min=localDate();
let trigger;function openBooking(service,master){closeMenu();if(!content.contains(form)){content.innerHTML='<span class="eyebrow">MAISON NOIR / ВАШ ВИЗИТ</span><h2>Время <em>для себя.</em></h2><p class="modal-note">Демонстрационная запись. Заявка сохранится только на этом устройстве и не будет отправлена в салон.</p>';content.append(form)}form.elements.service.value=service||services[0][0];form.elements.master.value=master||'Любой мастер';form.elements.date.min=localDate();trigger=document.activeElement;dialog.showModal();document.body.classList.add('modal-open')}
document.querySelectorAll('[data-book],[data-service],[data-master]').forEach(e=>e.onclick=()=>openBooking(e.dataset.service,e.dataset.master));
$('.dialog-close').onclick=()=>dialog.close();dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()};dialog.onclose=()=>{document.body.classList.remove('modal-open');trigger?.focus()};
const escapeHTML=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
form.elements.phone.oninput=()=>form.elements.phone.setCustomValidity('');form.elements.date.oninput=()=>form.elements.date.setCustomValidity('');
form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));if(data.phone.replace(/\D/g,'').length<10){form.elements.phone.setCustomValidity('Введите не менее 10 цифр.');form.elements.phone.reportValidity();return}if(data.date<localDate()){form.elements.date.setCustomValidity('Выберите сегодняшний или будущий день.');form.elements.date.reportValidity();return}let stored=true;try{localStorage.setItem('maison-noir-demo-booking',JSON.stringify({...data,createdAt:new Date().toISOString()}))}catch{stored=false}content.replaceChildren();content.innerHTML=`<span class="success-icon"><svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-check"></use></svg></span><h2>${stored?'Демозапись<br><em>сохранена.</em>':'Ваш выбор<br><em>сформирован.</em>'}</h2><p class="success-copy">${escapeHTML(data.name)}, ${stored?'ваш выбор сохранён в браузере.':'браузер не разрешил сохранить данные.'} Это демонстрация: салон не получил заявку, время не забронировано.</p><div class="booking-summary">${escapeHTML(data.service)}<br>${escapeHTML(data.master)} · ${new Date(data.date+'T12:00:00').toLocaleDateString('ru-RU')} · ${escapeHTML(data.time)}</div><button class="gold-button" id="done-booking">Отлично <span><svg class="mn-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mn-out"></use></svg></span></button>`;$('#done-booking').onclick=()=>dialog.close()};
$('#year').textContent=new Date().getFullYear();
