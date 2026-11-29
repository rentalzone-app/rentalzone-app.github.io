// Account-deletion pages: one small script, no third-party code. Tokens are read from the URL FRAGMENT (never sent to a server by the browser).
(function () {
  // frame guard: never run or show inside a frame (the page CSS keeps the body hidden until this line)
  try { if (window.top !== window.self) return; } catch (e) { return; }
  document.body.className += ' rz-top';
  var cfg = window.RZ_DELETION || {}; var msg = document.getElementById('msg'); var d = msg.dataset; var page = d.page;
  var configured = typeof cfg.api === 'string' && /^https:\/\//.test(cfg.api);
  function say(t) { msg.textContent = t; }
  function call(body) {
    if (!configured) { say(d.failed); return Promise.reject(new Error('not configured')); }
    return fetch(cfg.api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  function hash() { var o = {}; location.hash.replace(/^#/, '').split('&').forEach(function (p) { var i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }); return o; }
  function captchaToken() { var el = document.getElementById('captcha'); return el && el.dataset.token ? el.dataset.token : undefined; }
  var widget = null;
  function captchaReset() { var c = document.getElementById('captcha'); if (c) delete c.dataset.token; if (widget !== null && window.turnstile) window.turnstile.reset(widget); }
  window.rzTurnstileReady = function () {
    var c = document.getElementById('captcha'); var cc = cfg.captcha || {};
    if (!c || cc.provider !== 'turnstile' || !cc.siteKey || !window.turnstile) return;
    widget = window.turnstile.render(c, { sitekey: cc.siteKey, language: document.documentElement.lang === 'ur' ? 'ur' : 'en',
      callback: function (t) { c.dataset.token = t; }, 'expired-callback': function () { delete c.dataset.token; }, 'error-callback': function () { delete c.dataset.token; } });
  };
  var el = function (id) { return document.getElementById(id); };
  if (page === 'request') {
    el('f').addEventListener('submit', function (e) {
      e.preventDefault(); say('');
      call({ action: 'request', email: el('email').value.trim(), captcha: captchaToken() }).then(function (r) {
        if (r.status === 200) { say(d.sent); el('f').reset(); } else if (r.body && r.body.error === 'captcha_failed') say(d.captcha); else say(d.failed);
        captchaReset();
      }).catch(function () { say(d.failed); captchaReset(); });
    });
  }
  if (page === 'confirm') {
    var token = hash().token;
    if (!token) { say(d.notoken); el('confirm').hidden = true; }
    el('confirm').addEventListener('click', function () {
      call({ action: 'confirm', token: token }).then(function (r) {
        if (r.status === 200 && r.body.ok) {
          el('confirm').hidden = true; el('result').hidden = false; el('rid').textContent = r.body.request_id; el('secret').textContent = r.body.status_secret || '';
          el('statuslink').href = el('statuslink').getAttribute('href') + '#rid=' + encodeURIComponent(r.body.request_id) + (r.body.status_secret ? '&secret=' + encodeURIComponent(r.body.status_secret) : '');
          say(d.done); history.replaceState(null, '', location.pathname);
        } else say(d.notoken);
      }).catch(function () { say(d.failed); });
    });
  }
  if (page === 'status') {
    var h = hash(); if (h.rid) el('rid').value = h.rid; if (h.secret) el('secret').value = h.secret;
    var check = function () {
      call({ action: 'status', request_id: el('rid').value.trim(), secret: el('secret').value.trim() }).then(function (r) {
        if (r.status === 200 && r.body.found) { el('result').hidden = false; el('state').textContent = r.body.status + (r.body.scheduled_for ? ' (' + r.body.scheduled_for + ')' : ''); say(''); }
        else { el('result').hidden = true; say(d.notfound); }
      }).catch(function () { say(d.failed); });
    };
    el('f').addEventListener('submit', function (e) { e.preventDefault(); check(); });
    el('cancel').addEventListener('click', function () {
      call({ action: 'cancel', request_id: el('rid').value.trim(), secret: el('secret').value.trim() }).then(function (r) { say(r.body && r.body.cancelled ? d.cancelled : d.notcancelled); if (r.body && r.body.cancelled) check(); }).catch(function () { say(d.failed); });
    });
    if (h.rid && h.secret) check();
  }
})();
