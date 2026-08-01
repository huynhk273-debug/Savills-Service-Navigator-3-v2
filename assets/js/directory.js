let ALL_CONTACTS = [];

loadJSON('assets/data/contacts.json').then(contacts => {
  ALL_CONTACTS = contacts;
  renderContacts(ALL_CONTACTS);
});

function avatarHtml(c) {
  if (c.photo) {
    return `<div class="avatar-circle lg"><img src="${c.photo}" alt="${c.name}" onerror="this.parentElement.outerHTML='<div class=&quot;avatar-circle lg&quot;>${initials(c.name)}</div>'"></div>`;
  }
  return `<div class="avatar-circle lg">${initials(c.name)}</div>`;
}

function renderContacts(list) {
  const grid = document.getElementById('contact-grid');
  if (!list.length) {
    grid.innerHTML = '<div class="empty-state">Không tìm thấy liên hệ phù hợp.</div>';
    return;
  }
  grid.innerHTML = list.map(c => `
    <div class="contact-card">
      ${avatarHtml(c)}
      <div class="c-name">${c.name}</div>
      <div class="c-role">${c.position} · ${c.businessUnitLabel}</div>
      <span class="c-email">✉ ${c.email}</span>
      <span class="c-teams">💬 Microsoft Teams</span>
    </div>
  `).join('');
}

document.getElementById('contact-search').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  if (!q) { renderContacts(ALL_CONTACTS); return; }
  const filtered = ALL_CONTACTS.filter(c =>
    c.name.toLowerCase().includes(q) ||
    c.position.toLowerCase().includes(q) ||
    c.businessUnitLabel.toLowerCase().includes(q)
  );
  renderContacts(filtered);
});
