const RECENT_KEY = 'savills_recent_searches';
const RECENT_MAX = 6;

function getRecentSearches() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function addRecentSearch(item) {
  try {
    let list = getRecentSearches();
    list = list.filter(x => !(x.assetId === item.assetId && x.needId === item.needId));
    list.unshift(item);
    list = list.slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) { /* localStorage unavailable, fail silently */ }
}

function clearRecentSearches() {
  try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
}
