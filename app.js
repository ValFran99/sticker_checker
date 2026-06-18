const STORAGE_KEY = 'albumsito-state';

let allStickers = [];
let state = {};
let activeFilter = 'todas';
let activeSection = '';
let searchQuery = '';

async function init() {
  const res = await fetch('data.json');
  allStickers = await res.json();
  state = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');

  populateSections();
  render();
  setupListeners();
  registerSW();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function populateSections() {
  const sections = [...new Set(allStickers.map(s => s.seccion))];
  const select = document.getElementById('section-filter');
  sections.forEach(sec => {
    const opt = document.createElement('option');
    opt.value = sec;
    opt.textContent = sec;
    select.appendChild(opt);
  });
}

function getFiltered() {
  const q = searchQuery.toLowerCase();
  return allStickers.filter(s => {
    const matchSearch = !q ||
      s.id.toLowerCase().includes(q) ||
      s.nombre.toLowerCase().includes(q);
    const matchFilter =
      activeFilter === 'todas' ||
      (activeFilter === 'tengo' && state[s.id]) ||
      (activeFilter === 'falta' && !state[s.id]);
    const matchSection = !activeSection || s.seccion === activeSection;
    return matchSearch && matchFilter && matchSection;
  });
}

function render() {
  const filtered = getFiltered();
  const grid = document.getElementById('grid');

  const total = allStickers.length;
  const tengo = allStickers.filter(s => state[s.id]).length;
  document.getElementById('stats').textContent = `${tengo} / ${total}`;

  grid.innerHTML = '';

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="empty">No se encontraron figuritas</p>';
    return;
  }

  const groupBySections = !searchQuery && !activeSection;
  let currentSection = null;

  filtered.forEach(sticker => {
    if (groupBySections && sticker.seccion !== currentSection) {
      currentSection = sticker.seccion;
      const header = document.createElement('div');
      header.className = 'section-header';
      header.textContent = currentSection;
      grid.appendChild(header);
    }

    const card = document.createElement('div');
    card.className = `card${state[sticker.id] ? ' tengo' : ''}`;
    card.innerHTML = `<div class="id">${sticker.id}</div><div class="nombre">${sticker.nombre}</div>`;
    card.addEventListener('click', () => toggle(sticker.id));
    grid.appendChild(card);
  });
}

function toggle(id) {
  state[id] = !state[id];
  saveState();
  render();
}

function setupListeners() {
  document.getElementById('search').addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    render();
  });

  document.querySelectorAll('.filter').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      render();
    });
  });

  document.getElementById('section-filter').addEventListener('change', e => {
    activeSection = e.target.value;
    render();
  });
}

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(console.error);
  }
}

init();
