function loadJSON(path) {
  return fetch(path).then(res => {
    if (!res.ok) throw new Error('Failed to load ' + path);
    return res.json();
  });
}

function initials(name) {
  return name.split(' ').filter(Boolean).slice(-2).map(w => w[0]).join('').toUpperCase();
}
