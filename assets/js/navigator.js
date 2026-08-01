const ASSET_ICONS = {
  'office': '🏢', 'retail': '🏬', 'apartment': '🏘️', 'villa': '🏡', 'shophouse': '🏪',
  'hotel-resort': '🏨', 'vacation-villas': '🌴', 'penthouse': '🏙️', 'townhouse': '🏘️',
  'development-land': '🚧', 'industrial-land': '🏭', 'warehouse': '📦', 'factory': '🏭',
  'logistics-land': '🚚', 'plant-machinery': '⚙️', 'healthcare': '🏥', 'business-entities': '💼'
};

let ASSET_TYPES = [], MAPPING = null, TABLES = null, BUS = [], CONTACTS = [];
let state = { asset: null, need: null, buId: null };
let currentStep = 1;

Promise.all([
  loadJSON('assets/data/asset_types.json'),
  loadJSON('assets/data/mapping.json'),
  loadJSON('assets/data/explore_tables.json'),
  loadJSON('assets/data/business_units.json'),
  loadJSON('assets/data/contacts.json')
]).then(([assets, mapping, tables, bus, contacts]) => {
  ASSET_TYPES = assets; MAPPING = mapping; TABLES = tables; BUS = bus; CONTACTS = contacts;
  renderStep1();
  renderProgress();

  // Support deep-link from "Recent searches" chips: ?asset=xxx&need=yyy
  const params = new URLSearchParams(window.location.search);
  const presetAsset = params.get('asset');
  const presetNeed = params.get('need');
  if (presetAsset && ASSET_TYPES.some(a => a.id === presetAsset)) {
    state.asset = presetAsset;
    renderStep1();
    renderStep2();
    if (presetNeed) {
      const candidates = candidateBUs();
      const validNeed = candidates.some(id => {
        const u = getUnit(id);
        return u && u.clientNeed.includes(presetNeed);
      });
      if (validNeed) {
        selectNeed(presetNeed, true);
        return;
      }
    }
    goToStep(2, true);
  }
});

function allUnits() {
  return [...TABLES.advisory, ...TABLES.brokerage];
}
function getUnit(id) { return allUnits().find(u => u.id === id); }
function getBU(id) { return BUS.find(b => b.id === id); }
function getContact(buId) { return CONTACTS.find(c => c.businessUnit === buId); }

function renderProgress() {
  const step = currentStep;
  const steps = [
    { n: 1, label: 'Asset type' },
    { n: 2, label: 'Client need' },
    { n: 3, label: 'Recommendation' }
  ];
  document.getElementById('progress-bar').innerHTML = steps.map((s, i) => {
    const isDone = s.n < step || (s.n === step && s.n === 3 && state.buId);
    const cls = isDone ? 'done' : (s.n === step ? 'active' : '');
    const marker = isDone ? '✓' : s.n;
    const line = i < steps.length - 1
      ? `<div class="progress-line"><span style="width:${s.n < step ? '100' : '0'}%"></span></div>`
      : '';
    return `<button type="button" class="progress-step ${cls}" data-step="${s.n}"><span class="num">${marker}</span>${s.label}</button>${line}`;
  }).join('');

  document.querySelectorAll('.progress-step.done').forEach(el => {
    el.addEventListener('click', () => goToStep(Number(el.dataset.step)));
  });
}

function goToStep(n, skipAnim) {
  const panels = { 1: document.getElementById('step-1'), 2: document.getElementById('step-2'), 3: document.getElementById('step-3') };
  const current = panels[currentStep];
  const next = panels[n];
  currentStep = n;

  function show() {
    Object.values(panels).forEach(p => { if (p !== next) p.style.display = 'none'; });
    next.style.display = '';
    next.classList.remove('leaving');
    void next.offsetWidth; // restart animation
    next.classList.add('step-panel');
    renderProgress();
    window.scrollTo({ top: 0, behavior: skipAnim ? 'auto' : 'smooth' });
  }

  if (skipAnim || current === next) { show(); return; }
  current.classList.add('leaving');
  setTimeout(show, 180);
}

document.getElementById('start-over').addEventListener('click', () => {
  state = { asset: null, need: null, buId: null };
  renderStep1();
  goToStep(1);
});

document.getElementById('back-to-1').addEventListener('click', () => goToStep(1));
document.getElementById('back-to-2').addEventListener('click', () => goToStep(2));

function renderStep1() {
  document.getElementById('asset-grid').innerHTML = ASSET_TYPES.map(a => `
    <div class="tile ${state.asset === a.id ? 'selected' : ''}" data-asset="${a.id}">
      <span class="tile-icon">${ASSET_ICONS[a.id] || '🏢'}</span>
      <span>${a.label}</span>
    </div>
  `).join('');
  document.querySelectorAll('#asset-grid .tile').forEach(tile => {
    tile.addEventListener('click', () => selectAsset(tile.dataset.asset));
  });
}

function selectAsset(assetId) {
  state.asset = assetId;
  state.need = null;
  state.buId = null;
  renderStep1();
  renderStep2();
  goToStep(2);
}

function candidateBUs() {
  return (MAPPING.assetToBusinessUnits[state.asset] || []);
}

function renderStep2() {
  const asset = ASSET_TYPES.find(a => a.id === state.asset);
  document.getElementById('selected-asset-label').textContent = asset ? asset.label : '';

  const buIds = candidateBUs();
  const needSet = [];
  buIds.forEach(id => {
    const u = getUnit(id);
    if (!u) return;
    u.clientNeed.forEach(n => { if (!needSet.includes(n)) needSet.push(n); });
  });

  document.getElementById('need-grid').innerHTML = needSet.map(n => `
    <div class="need-tile ${state.need === n ? 'selected' : ''}" data-need="${encodeURIComponent(n)}">${n}</div>
  `).join('');

  document.querySelectorAll('#need-grid .need-tile').forEach(tile => {
    tile.addEventListener('click', () => selectNeed(decodeURIComponent(tile.dataset.need)));
  });
}

function selectNeed(need, skipAnim) {
  state.need = need;

  const buIds = candidateBUs();
  const matches = buIds.filter(id => {
    const u = getUnit(id);
    return u && u.clientNeed.includes(need);
  });

  let chosen = matches[0];
  if (matches.length > 1) {
    const priority = MAPPING.tieBreakPriority || [];
    const preferred = priority.find(p => matches.includes(p));
    if (preferred) chosen = preferred;
  }
  state.buId = chosen;

  renderStep2();
  renderStep3();
  goToStep(3, skipAnim);

  const asset = ASSET_TYPES.find(a => a.id === state.asset);
  if (asset) {
    addRecentSearch({
      assetId: state.asset,
      assetLabel: asset.label,
      needId: need,
      needLabelShort: need.length > 28 ? need.slice(0, 26) + '…' : need
    });
  }
}

function renderServicesList(services) {
  if (Array.isArray(services)) {
    return `<ul>${services.map(s => `<li>${s}</li>`).join('')}</ul>`;
  }
  return `<div style="font-weight:700;margin-bottom:6px;">${services.heading}</div><ul>${services.items.map(s => `<li>${s}</li>`).join('')}</ul>`;
}

function avatarHtml(contact) {
  if (contact && contact.photo) {
    return `<div class="avatar-circle"><img src="${contact.photo}" alt="${contact.name}" onerror="this.parentElement.outerHTML='<div class=&quot;avatar-circle&quot;>${initials(contact.name)}</div>'"></div>`;
  }
  return `<div class="avatar-circle">${contact ? initials(contact.name) : ''}</div>`;
}

function renderStep3() {
  const unit = getUnit(state.buId);
  const bu = getBU(state.buId);
  const contact = getContact(state.buId);
  if (!unit || !bu) return;

  const assetList = unit.asset || unit.assetType || [];
  const asset = ASSET_TYPES.find(a => a.id === state.asset);

  const contactHtml = contact ? `
    <div class="contact-card">
      ${avatarHtml(contact)}
      <div class="c-name">${contact.name}</div>
      <div class="c-role">${contact.position}</div>
      <span class="c-email">✉ ${contact.email}</span>
      <span class="c-teams">💬 Microsoft Teams</span>
      <button class="btn btn-primary" id="copy-email-btn" style="width:100%;justify-content:center;">⧉ Copy referral email</button>
    </div>
  ` : '<div class="contact-card">Chưa có contact cho bộ phận này.</div>';

  document.getElementById('step-3-content').innerHTML = `
    <div class="recommendation-panel">
      <div class="rec-eyebrow">Đề xuất phù hợp nhất</div>
      <h2>${bu.name}</h2>
      <p>${bu.description}</p>
    </div>
    <div class="rec-grid">
      <div>
        <div class="rec-block">
          <h4>Typical asset</h4>
          <ul>${assetList.map(a => `<li>${a}</li>`).join('')}</ul>
        </div>
        <div class="rec-block" style="margin-top:16px;">
          <h4>Sub-services</h4>
          ${renderServicesList(unit.services)}
        </div>
      </div>
      <div>${contactHtml}</div>
    </div>
    <div class="why-box">
      <h4>Why this recommendation</h4>
      <p>Với tài sản <strong>${asset ? asset.label : ''}</strong> và nhu cầu khách hàng là <strong>“${state.need}”</strong>, đây là phạm vi asset và client need thuộc bộ phận <strong>${bu.name}</strong> theo bảng Explore Services — nên đây là đầu mối phù hợp nhất để giới thiệu khách hàng.</p>
    </div>
  `;

  const copyBtn = document.getElementById('copy-email-btn');
  if (copyBtn && contact) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(contact.email).then(() => {
        copyBtn.textContent = '✓ Copied!';
        setTimeout(() => { copyBtn.textContent = '⧉ Copy referral email'; }, 1500);
      }).catch(() => {
        alert(contact.email);
      });
    });
  }
}
