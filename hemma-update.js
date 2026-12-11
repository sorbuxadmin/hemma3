'use strict';

function initHemmaUpdate(canNavigate) {
  const local = document.querySelector('meta[name="hemma-revision"]')?.content;
  const button = document.getElementById('hemmaUpdate');
  const status = document.getElementById('hemmaUpdateStatus');
  let available = null;
  let checking = false;
  let lastCheck = -Infinity;

  async function check() {
    if (!local || document.hidden || !navigator.onLine || checking || performance.now() - lastCheck < 1500) return;
    checking = true;
    lastCheck = performance.now();
    const manifest = new URL('./hemma-release.json', location.href);
    manifest.searchParams.set('_check', crypto.randomUUID());
    try {
      const response = await fetch(manifest, {cache:'no-store', redirect:'error'});
      if (!response.ok) return;
      const {revision} = await response.json();
      if (typeof revision !== 'string' || !/^\d+\.\d+\.\d+$/.test(revision)) return;
      available = revision !== local ? revision : null;
      button.hidden = !available;
      if (!available) status.textContent = '';
    } catch {
      // An offline or failed version check leaves the current page usable.
    } finally {
      checking = false;
    }
  }

  button.onclick = () => {
    if (!available) return;
    if (!canNavigate()) {
      status.textContent = 'Spara eller avsluta pågående ändringar innan du uppdaterar.';
      return;
    }
    const target = new URL(location.href);
    target.searchParams.set('_hemma', available + '-' + crypto.randomUUID());
    location.replace(target.href);
  };

  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('focus', check);
  window.addEventListener('online', check);
  check();
}
