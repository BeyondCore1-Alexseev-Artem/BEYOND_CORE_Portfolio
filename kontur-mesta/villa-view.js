const frame = document.querySelector('#villa-view');
const toggle = document.querySelector('#view-toggle');
const controls = frame.querySelector('.scene-controls');
const hint = frame.querySelector('.drag-hint');
const status = document.querySelector('#scene-status');
let starting;
let ready = false;

function setModelMode(enabled) {
  frame.dataset.mode = enabled ? 'model' : 'render';
  toggle.setAttribute('aria-pressed', String(enabled));
  toggle.textContent = enabled ? 'К визуализации' : 'Смотреть в 3D';
  controls.hidden = !enabled || !ready;
  hint.hidden = !enabled || !ready;
}

toggle.addEventListener('click', async () => {
  if (frame.dataset.mode === 'model') {
    status.textContent = '';
    setModelMode(false);
    return;
  }
  if (ready) {
    status.textContent = '';
    setModelMode(true);
    return;
  }

  toggle.disabled = true;
  status.textContent = 'Загружаем 3D-модель…';
  // The model needs its visible dimensions to size the canvas.
  setModelMode(true);
  try {
    starting ??= import('./scene.js').then(module => module.mountVilla());
    await starting;
    ready = true;
    frame.classList.add('model-ready');
    status.textContent = '';
    setModelMode(true);
  } catch {
    starting = undefined;
    setModelMode(false);
    status.textContent = '3D недоступно в этом браузере.';
  } finally {
    toggle.disabled = false;
  }
});
