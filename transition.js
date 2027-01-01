// Page transition between index.html and portfolio.html
(() => {
  const root = document.documentElement;
  const wipe = document.querySelector('.page-wipe');
  const text = wipe.querySelector('.wipe-label');
  let going, failsafe;

  // remove every covering state at once, without animating
  function reset() {
    clearTimeout(going);
    clearTimeout(failsafe);
    wipe.style.transition = 'none';
    wipe.classList.remove('cover', 'leave');
    root.classList.remove('wipe-in');
    void wipe.offsetWidth;
    wipe.style.transition = '';
  }

  // arrived through a transition: already covered by the <head> script, so slide away
  if (root.classList.contains('wipe-in')) {
    text.textContent = root.dataset.wipeLabel || '';
    // wait until the page has finished its heavy work, so the slide does not stutter
    const ready = new Promise((done) => {
      if (document.readyState === 'complete') done();
      else addEventListener('load', done, { once: true });
      setTimeout(done, 1500);
    });
    ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!root.classList.contains('wipe-in')) return;          // already cleared
      wipe.style.transition = 'none';
      wipe.classList.add('leave');
      root.classList.remove('wipe-in');
      failsafe = setTimeout(reset, 1500);
      if (!wipe.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return reset();
      wipe.animate(                                             // runs off the main thread
        [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-100%,0)' }],
        { duration: 850, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }
      ).onfinish = reset;
    })));
  }

  document.querySelectorAll('a[data-transition]').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.pathname === location.pathname) return;      // same page: normal jump
      e.preventDefault();
      reset();
      const name = link.dataset.label || link.textContent.replace('↗', '').trim();
      text.textContent = name;
      try {
        sessionStorage.setItem('wipe', '1');
        sessionStorage.setItem('wipeLabel', name);
      } catch (_) {}
      wipe.classList.add('cover');
      going = setTimeout(() => { location.href = link.href; }, 750);
      failsafe = setTimeout(reset, 5000);                   // page never arrived
    });
  });

  // Back / Forward: never leave the panel over the page
  addEventListener('pagehide', () => clearTimeout(failsafe));
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    try { sessionStorage.removeItem('wipe'); } catch (_) {}
    reset();
  });
})();
