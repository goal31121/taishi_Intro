/* lang.js — Japanese / English. Picks a language, fills in the page, and tells the film when it changes.
   Order of preference: ?lang=en or ?lang=ja, the visitor's last choice, then the browser language. */
(() => {
  const S = window.Story, KEY = 'story-lang', ok = (l) => l === 'ja' || l === 'en', hooks = [];
  const first = () => {
    const q = new URLSearchParams(location.search).get('lang'); if (ok(q)) return q;
    try { const s = localStorage.getItem(KEY); if (ok(s)) return s; } catch (e) { /* private mode */ }
    return /^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en';
  };
  S.lang = first();
  S.tr = (o) => o[S.lang];
  S.word = (k) => S.WORDS[S.lang][k];
  S.onLang = (f) => { hooks.push(f); };
  const buttons = [...document.querySelectorAll('#lang button')];
  function page() {
    document.documentElement.lang = S.lang; document.title = S.word('doc');
    document.querySelectorAll('[data-t]').forEach((e) => { e.innerHTML = S.word(e.dataset.t); });
    document.querySelectorAll('[data-label]').forEach((e) => e.setAttribute('aria-label', S.word(e.dataset.label)));
    document.querySelectorAll('a[data-go]').forEach((a) => { a.href = `${a.dataset.go}?lang=${S.lang}`; }); /* the other page opens in the same language */
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === S.lang));
  }
  S.setLang = (l) => {
    if (!ok(l) || l === S.lang) return; S.lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* private mode */ }
    const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); try { history.replaceState(null, '', u); } catch (e) { /* opened as a file */ } }
    page(); hooks.forEach((f) => f());
  };
  buttons.forEach((b) => { b.onclick = () => S.setLang(b.dataset.lang); });
  page();
})();
