'use strict';

// Keep website-only services out of the portable file.
// Configure the verified production origin, path and analytics per project.
const launchParams = location.protocol === 'file:' ? null : new URLSearchParams(location.search);
const fromDirectory = launchParams?.get('from') === 'webApps';
if (launchParams && (launchParams.has('from') || launchParams.has('__launch'))) {
  const clean = new URL(location.href);
  clean.searchParams.delete('from');
  clean.searchParams.delete('__launch');
  history.replaceState(history.state, '', clean.href);
}
const installedMode = !fromDirectory && (navigator.standalone === true ||
  (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone), (display-mode: minimal-ui)').matches));
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const button = document.getElementById('update');
  const status = document.getElementById('updateStatus');
  const workers = navigator.serviceWorker;
  workers.register('./sw.js', {updateViaCache:'none'})
    .catch(error => console.warn('Offline cache unavailable', error));

  function report(key) {
    status.dataset.text = key;
    status.textContent = (messages[document.documentElement.lang] || messages.en)[key] || '';
  }

  // On a first, uncontrolled visit the network has already supplied this page.
  if (!workers.controller) {
    workers.ready.then(reg => {
      const msg = installedMode ? 'prime-installed' : 'prime-browser';
      if (typeof MessageChannel !== 'function') { reg.active?.postMessage(msg); return; }
      const channel = new MessageChannel();
      const timer = setTimeout(() => channel.port1.close(), 30000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        if (event.data) window.dispatchEvent(new Event('webapp-cache-ready'));
      };
      try { reg.active?.postMessage(msg, [channel.port2]); }
      catch { clearTimeout(timer); channel.port1.close(); }
    }).catch(()=>{});
  }
  const hint = document.querySelector('[data-text="browserUpdates"]');
  if (installedMode && hint) {
    hint.dataset.text = 'updates';
    hint.textContent = (messages[document.documentElement.lang] || messages.en).updates;
  }
  button.hidden = !installedMode;
  button.onclick = async () => {
    if (button.disabled) return;
    button.disabled = true;
    report('checking');
    const channel = new MessageChannel();
    let timer;
    try {
      const version = await new Promise((resolve, reject) => {
        timer = setTimeout(reject, 30000);
        channel.port1.onmessage = event => resolve(event.data);
        workers.ready.then(reg => {
          reg.active.postMessage('check-and-update', [channel.port2]);
        }).catch(reject);
      });
      if (!Number.isInteger(version)) throw Error('Update unavailable');
      if (version <= Number(RELEASE.slice(1))) report('latest');
      else {
        report('updated');
      }
    } catch {
      report('updateFailed');
    } finally {
      clearTimeout(timer);
      channel.port1.close();
      button.disabled = false;
    }
  };
}

// Count public page visits only. Keep URL parameters and application data private.
(() => {
  const path = '/clinometer/';
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      (location.pathname !== path && location.pathname !== path + 'index.html') ||
      window.top !== window.self || !navigator.onLine) return;

  function countVisit() {
    if (document.visibilityState !== 'visible' || document.prerendering) return;
    document.removeEventListener('visibilitychange', countVisit);
    if (!navigator.onLine) return;
    const endpoint = 'https://taione.goatcounter.com/count?p=' + path +
      '&t=clinometer&rnd=' + Math.random().toString(36).slice(2);
    fetch(endpoint, {
      mode: 'no-cors', credentials: 'omit', referrerPolicy: 'origin',
      cache: 'no-store'
    }).catch(() => {}); // A blocked counter must not affect the tool.
  }
  document.addEventListener('visibilitychange', countVisit);
  countVisit();
})();
// End page count.

(() => {
  if (typeof window === 'undefined' || location.origin !== 'https://peterkuo.github.io' ||
      !['/clinometer/', '/clinometer/index.html'].includes(location.pathname)) return;
  const labels = {
    en: 'Online page views only', 'zh-TW': '只統計線上頁面瀏覽', 'zh-CN': '仅统计在线页面浏览',
    ja: 'オンラインのページ閲覧のみ', ko: '온라인 페이지 조회만 집계',
    es: 'Solo visitas en línea', pt: 'Apenas visitas online', fr: 'Consultations en ligne uniquement',
    de: 'Nur Online-Seitenaufrufe', it: 'Solo visualizzazioni online', ru: 'Только просмотры онлайн',
    tr: 'Yalnızca çevrimiçi sayfa görüntülemeleri', ar: 'مشاهدات الصفحة عبر الإنترنت فقط',
    hi: 'केवल ऑनलाइन पेज व्यू', bn: 'শুধু অনলাইন পৃষ্ঠা দর্শন',
    id: 'Hanya kunjungan halaman daring', vi: 'Chỉ đếm lượt xem trực tuyến', th: 'นับเฉพาะการเข้าชมหน้าออนไลน์'
  };
  function notice() {
    const status = document.getElementById('updateStatus');
    if (!status) return;
    const note = document.createElement('small');
    note.dir = 'auto';
    note.style.display = 'block';
    note.style.overflowWrap = 'anywhere';
    function translate() {
      const lang = document.documentElement.lang.replace(/^zh-Hant.*$/, 'zh-TW').replace(/^zh-Hans.*$/, 'zh-CN');
      note.textContent = (labels[lang] || labels.en) + ' · GoatCounter';
    }
    translate();
    status.after(note);
    new MutationObserver(translate).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notice, {once:true});
  else notice();
})();

// Share clean app link from Help (R053). Falls back to clipboard with a non-shifting 1.8s toast.
(() => {
  const shareBtn = document.getElementById('share');
  const shareStatus = document.getElementById('shareStatus');
  if (!shareBtn || !shareStatus) return;
  let fadeTimer, clearTimer;
  function showStatus(key) {
    clearTimeout(fadeTimer);
    clearTimeout(clearTimer);
    shareStatus.dataset.text = key;
    const dict = messages[document.documentElement.lang] || messages.en;
    shareStatus.textContent = dict[key] || '';
    shareStatus.classList.add('show');
    fadeTimer = setTimeout(() => {
      shareStatus.classList.remove('show');
      clearTimer = setTimeout(() => {
        shareStatus.dataset.text = '';
        shareStatus.textContent = '';
      }, 240);
    }, 1800);
  }
  shareBtn.onclick = async () => {
    const url = new URL('./', location.href).href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: document.title, url });
        clearTimeout(fadeTimer);
        clearTimeout(clearTimer);
        shareStatus.classList.remove('show');
        shareStatus.dataset.text = '';
        shareStatus.textContent = '';
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      if (!navigator.clipboard?.writeText) throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      showStatus('shareCopied');
    } catch {
      showStatus('shareFailed');
    }
  };
})();
