// 旅のしおり：読み込み中のスケルトンスクリーン
// <body> の先頭で読み込み、本文の描画・文字・最初の画像が揃ったらフェードアウトする。
(function () {
  'use strict';
  var done;
  // anim.js はこの完了を待ってから登場アニメーションを始める
  window.skeletonReady = new Promise(function (resolve) { done = resolve; });
  var start = Date.now();
  var MIN_MS = 400;   // 一瞬だけ点滅して見えないための最短表示時間
  var MAX_MS = 4000;  // 画像などが遅くても、これ以上は待たせない

  var css =
    '.skel{position:fixed;inset:0;z-index:9997;background:#FAF7F2;overflow:hidden;transition:opacity .35s ease}' +
    '.skel.hide{opacity:0;pointer-events:none}' +
    '.skel-b{position:relative;overflow:hidden;background:#EAE4DA;border-radius:8px}' +
    '.skel-b::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent);animation:skelShine 1.2s ease-in-out infinite}' +
    '@keyframes skelShine{to{transform:translateX(100%)}}' +
    '.skel-head{height:64px;background:#ed1b23;display:flex;align-items:center;justify-content:space-between;padding:0 24px}' +
    '.skel-head .skel-b{background:rgba(255,255,255,.28);height:16px}' +
    '.skel-hero{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:64px 24px;background:#E3D6CF}' +
    '.skel-hero.tall{min-height:400px}' +
    '.skel-hero .skel-b{background:#D3C2BA}' +
    '.skel-wrap{max-width:1080px;margin:0 auto;padding:32px 24px;display:flex;flex-direction:column;gap:24px}' +
    '.skel-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}' +
    '.skel-card{background:#fff;border:1px solid #EAE4DA;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:16px}' +
    '.skel-row{display:flex;gap:16px;align-items:flex-start}' +
    '.skel-row .skel-card{flex:1}' +
    '.skel-dot{width:16px;height:16px;border-radius:50%;flex-shrink:0;margin-top:24px}' +
    '@media (prefers-reduced-motion:reduce){.skel-b::after{animation:none;display:none}.skel{transition:none}}' +
    '@media print{.skel{display:none!important}}';

  function b(w, h, extra) {
    return '<div class="skel-b" style="width:' + w + ';height:' + h + 'px;' + (extra || '') + '"></div>';
  }
  function repeat(n, s) { return new Array(n + 1).join(s); }

  var card = '<div class="skel-card">' + b('100%', 144) + b('64%', 24) + b('100%', 16) + b('80%', 16) + '</div>';
  var line = '<div class="skel-card">' + b('48%', 24) + b('88%', 16) + b('120px', 32) + '</div>';
  var timeline = repeat(3, '<div class="skel-row"><div class="skel-b skel-dot"></div>' + line + '</div>');
  var grid = '<div class="skel-grid">' + repeat(3, card) + '</div>';
  var banner = '<div class="skel-hero">' + b('min(280px,70%)', 40) + b('min(360px,88%)', 16) + '</div>';

  var page = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index';
  var body;
  if (page === 'index') {
    body = '<div class="skel-hero tall">' + b('136px', 32, 'border-radius:99px') + b('min(520px,88%)', 56) + b('min(320px,72%)', 16) +
      b('min(400px,88%)', 40, 'border-radius:99px') + '</div>' +
      '<div class="skel-wrap">' + b('100%', 136, 'border-radius:16px') + grid + '</div>';
  } else if (page === 'route') {
    body = banner + '<div class="skel-wrap">' + b('100%', 40) + b('100%', 96, 'border-radius:16px') + timeline + '</div>';
  } else if (page.indexOf('itinerary_day') === 0) {
    body = banner + '<div class="skel-wrap">' + timeline + '</div>';
  } else if (page === 'caution') {
    body = banner + '<div class="skel-wrap">' + b('100%', 160, 'border-radius:16px') + '<div class="skel-grid">' +
      repeat(2, '<div class="skel-card">' + b('48%', 24) + repeat(5, b('100%', 24)) + '</div>') + '</div></div>';
  } else {
    body = banner + '<div class="skel-wrap">' + b('240px', 32) + grid + grid + '</div>';
  }

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var skel = document.createElement('div');
  skel.className = 'skel';
  skel.setAttribute('role', 'status');
  skel.setAttribute('aria-label', 'Loading');
  skel.innerHTML = '<div class="skel-head">' + b('240px', 16, 'max-width:56%') + b('96px', 16) + '</div>' + body;
  document.body.appendChild(skel);

  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    setTimeout(function () {
      done();
      skel.classList.add('hide');
      setTimeout(function () { skel.remove(); }, 400);
    }, Math.max(0, MIN_MS - (Date.now() - start)));
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = img.onerror = resolve;
      img.src = src;
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var waits = [];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    var layer = document.getElementById('heroBgLayer');
    var m = layer && /url\("?(.*?)"?\)/.exec(layer.style.backgroundImage || '');
    if (m) waits.push(loadImage(m[1]));
    Array.prototype.forEach.call(document.images, function (img) {
      if (img.complete || img.loading === 'lazy' || !img.getAttribute('src')) return;
      var r = img.getBoundingClientRect();
      if (r.top < window.innerHeight) waits.push(loadImage(img.src));
    });
    Promise.all(waits).then(finish, finish);
  });
  setTimeout(finish, MAX_MS);
})();
