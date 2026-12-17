"use strict";

const $ = id => document.getElementById(id);
const { steps, bot, endpoint } = launchBrief;
const reviewIndex = steps.length;
const storageKey = "beyond-core-launch-brief-v1";
const fields = steps.flatMap(step => step.fields);
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long", timeStyle: "short", timeZone: "Europe/Moscow",
});
let draft = { answers: {}, step: 0, reached: 0 };
let dateStamp = "";
let sent = false;
let sending = false;
let changes = 0;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  if (saved && saved.answers && typeof saved.answers === "object" &&
      Number.isInteger(saved.step) && Number.isInteger(saved.reached) &&
      saved.step >= 0 && saved.step <= saved.reached && saved.reached <= reviewIndex) {
    draft = saved;
  }
} catch {}
const isVisible = field => !field.when || field.when(draft.answers);
const answer = field => draft.answers[field.id];
const visibleAnswers = step => step.fields.filter(field => {
  const value = answer(field);
  return isVisible(field) && (Array.isArray(value) ? value.length : typeof value === "string" && value.trim());
});
const displayAnswer = field => (
  Array.isArray(answer(field)) ? answer(field).join(", ") : answer(field).trim()
);
const getDate = () => dateStamp || (dateStamp = dateFormat.format(new Date()) + " (МСК)");
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(draft));
    $("saved").textContent = "Черновик сохранён";
  } catch {
    $("saved").textContent = "Сохранение недоступно";
  }
}
function make(tag, label, cls) {
  const element = document.createElement(tag);
  if (label) element.textContent = label;
  if (cls) element.className = cls;
  return element;
}
function updateConditions() {
  for (const field of fields) {
    if (!isVisible(field)) delete draft.answers[field.id];
    const wrapper = $("field-" + field.id);
    if (!wrapper) continue;
    wrapper.hidden = !isVisible(field);
    for (const input of wrapper.querySelectorAll("input,select,textarea")) {
      input.disabled = wrapper.hidden;
      if (wrapper.hidden) {
        if (input.type === "checkbox") input.checked = false;
        else input.value = "";
      }
    }
  }
}
function handleInput(field, value) {
  draft.answers[field.id] = value;
  changes++;
  sent = false;
  updateConditions();
  save();
}
function renderField(field) {
  const id = "answer-" + field.id;
  const wrapper = make(field.choices ? "fieldset" : "div", "", "field");
  wrapper.id = "field-" + field.id;
  if (field.choices) {
    wrapper.append(make("legend", field.title));
    const checks = make("div", "", "checks");
    for (const choice of field.choices) {
      const label = make("label");
      const input = make("input");
      input.type = "checkbox";
      input.value = choice;
      input.checked = Array.isArray(answer(field)) && answer(field).includes(choice);
      input.addEventListener("change", () => handleInput(field, [...checks.querySelectorAll("input:checked")].map(item => item.value)));
      label.append(input, document.createTextNode(choice));
      checks.append(label);
    }
    wrapper.append(checks);
  } else {
    const label = make("label", field.title + (field.required ? " *" : ""));
    label.htmlFor = id;
    const input = make(field.options ? "select" : field.type === "textarea" ? "textarea" : "input");
    input.id = id;
    if (field.options) {
      input.append(new Option("Выберите вариант", "", true, true));
      for (const option of field.options) input.append(new Option(option, option));
    } else {
      if (field.type !== "textarea") input.type = field.type || "text";
      input.maxLength = field.type === "textarea" ? 1400 : 240;
      if (field.autocomplete) input.autocomplete = field.autocomplete;
      if (field.id === 1) input.pattern = String.raw`\s*\S+(?:\s+\S+)+\s*`;
    }
    input.required = Boolean(field.required);
    input.value = typeof answer(field) === "string" ? answer(field) : "";
    input.addEventListener("input", () => handleInput(field, input.value));
    if (field.hint) input.setAttribute("aria-describedby", id + "-hint");
    wrapper.append(label, input);
  }
  if (field.hint) {
    const hint = make("small", field.hint);
    hint.id = id + "-hint";
    wrapper.append(hint);
  }
  return wrapper;
}
function renderNavigation() {
  const names = [...steps.map(step => step.title), "Проверка и отправка"];
  $("step-list").replaceChildren(...names.map((name, index) => {
    const item = make("li");
    const button = make("button", "", "step-link");
    button.type = "button";
    button.disabled = index > draft.reached;
    if (index === draft.step) button.setAttribute("aria-current", "step");
    button.append(make("span", String(index + 1)), document.createTextNode(name));
    button.onclick = () => go(index);
    item.append(button);
    return item;
  }));
  $("progress").max = names.length;
  $("progress").value = draft.step + 1;
  $("counter").textContent = "Шаг " + (draft.step + 1) + " из " + names.length;
}
function completedText() {
  const lines = ["Бриф на запуск сайта", "Имя и фамилия: " + displayAnswer(fields[0]), "Дата: " + getDate()];
  for (const step of steps) {
    const selected = visibleAnswers(step).filter(field => field.id !== 1);
    if (!selected.length) continue;
    lines.push("", step.title);
    for (const field of selected) lines.push(field.title + ": " + displayAnswer(field));
  }
  return lines.join("\n");
}
function renderReview() {
  $("summary").replaceChildren(make("p", "Дата заполнения: " + getDate(), "caption"));
  steps.forEach((step, index) => {
    const group = make("section", "", "review-group");
    const heading = make("div", "", "review-head");
    const edit = make("button", "Изменить", "quiet");
    edit.setAttribute("aria-label", "Изменить раздел " + step.title);
    edit.onclick = () => go(index);
    heading.append(make("h3", step.title), edit);
    const list = make("dl");
    for (const field of visibleAnswers(step)) list.append(make("dt", field.title), make("dd", displayAnswer(field)));
    group.append(heading);
    if (list.childElementCount) group.append(list);
    else group.append(make("p", "Ответов пока нет", "caption"));
    $("summary").append(group);
  });
  $("telegram").disabled = sending || sent;
  $("telegram").textContent = endpoint ? (sent ? "Отправлено" : "Отправить в Telegram") : "Открыть Telegram";
  $("telegram-hint").textContent = endpoint
    ? "Бриф поступит Артёму через Telegram-бота."
    : "Бриф скопируется. В чате с ботом вставьте его и нажмите «Отправить».";
}
function render(focus = false) {
  renderNavigation();
  const review = draft.step === reviewIndex;
  $("brief").hidden = review;
  $("review").hidden = !review;
  if (review) {
    renderReview();
    if (focus) $("review-title").focus();
  } else {
    const step = steps[draft.step];
    $("step-title").textContent = step.title;
    $("step-caption").textContent = step.caption;
    $("fields").replaceChildren(...step.fields.map(renderField));
    $("back").hidden = draft.step === 0;
    $("next").textContent = draft.step === reviewIndex - 1 ? "Проверить ответы" : "Продолжить";
    updateConditions();
    if (focus) $("step-title").focus();
  }
}
function incompleteBefore(target) {
  return steps.findIndex((step, index) => index < target && step.fields.some(field => {
    const value = answer(field);
    return isVisible(field) && field.required && (typeof value !== "string" || !value.trim());
  }));
}
function go(target) {
  const incomplete = incompleteBefore(target);
  draft.step = incomplete === -1 ? target : incomplete;
  draft.reached = Math.max(draft.step, draft.reached);
  $("result").textContent = "";
  $("manual-copy").hidden = true;
  save();
  render(true);
  if (incomplete !== -1) $("brief").reportValidity();
}
$("brief").addEventListener("submit", event => {
  event.preventDefault();
  go(draft.step + 1);
});
$("back").onclick = () => go(draft.step - 1);
$("reset").onclick = () => {
  if (!confirm("Очистить все ответы в этом браузере?")) return;
  draft = { answers: {}, step: 0, reached: 0 };
  dateStamp = "";
  sent = false;
  changes++;
  go(0);
};
async function copyBrief() {
  const text = completedText();
  try {
    await navigator.clipboard.writeText(text);
    $("manual-copy").hidden = true;
    return true;
  } catch {
    $("manual-copy").hidden = false;
    $("copy-text").value = text;
    $("copy-text").focus();
    $("copy-text").select();
    return false;
  }
}
$("copy").onclick = async () => {
  $("result").textContent = await copyBrief()
    ? "Бриф скопирован. Его можно вставить в любое сообщение."
    : "Скопируйте выделенный текст.";
};
$("telegram").onclick = async () => {
  if (!endpoint) {
    if (await copyBrief()) window.location.assign(bot);
    else {
      const link = make("a", "Открыть чат с ботом");
      link.href = bot;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      $("result").replaceChildren("Скопируйте выделенный текст. ", link);
    }
    return;
  }
  if (sending || sent) return;
  const revision = changes;
  sending = true;
  $("telegram").disabled = true;
  $("result").textContent = "Отправляем бриф…";
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: displayAnswer(fields[0]), date: getDate(), text: completedText() }),
      signal: AbortSignal.timeout(18000),
    });
    if (!response.ok || !(await response.json()).ok) throw new Error("Delivery failed");
    if (revision === changes) sent = true;
    $("result").textContent = revision === changes
      ? "Бриф доставлен в Telegram."
      : "Предыдущая версия брифа доставлена. Текущие ответы можно отправить отдельно.";
  } catch {
    $("result").textContent = "Не удалось подтвердить доставку. Повторите попытку или скопируйте бриф.";
  } finally {
    sending = false;
    if (draft.step === reviewIndex) renderReview();
  }
};
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const light = theme === "light";
  $("theme").textContent = light ? "☾ Тёмная тема" : "☀ Светлая тема";
  $("theme").setAttribute("aria-pressed", String(light));
  document.querySelector('meta[name="theme-color"]').content = light ? "#f7f3fa" : "#130e19";
}
let theme = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
try { theme = localStorage.getItem("beyond-core-brief-theme") || theme; } catch {}
setTheme(theme === "light" ? "light" : "dark");
$("theme").onclick = () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  setTheme(next);
  try { localStorage.setItem("beyond-core-brief-theme", next); } catch {}
};
updateConditions();
const incomplete = incompleteBefore(draft.step);
if (incomplete !== -1) draft.step = incomplete;
render();
