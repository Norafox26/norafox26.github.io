/* Norafox-Bento 选角封面 Folio 与共享立绘转场模块 */
(() => {
  const { $, reduced } = window.NorafoxCore;
  const startNorafox = window.startNorafox;

startNorafox((route, profiles, { showPortrait, warmPortrait }) => {
  let selected = 0,
    returning = false;
  const motion = reduced;
  const running = new Set();
  let activeFlight, outgoing;
  // Only the folio link skips the generic delayed fade. Keep native hash history.
  let galleryLink;
  route.addEventListener('click', (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    galleryLink = e.target.closest('.folio header nav a[href="#/gallery"]');
  });
  function takeGalleryLink() {
    const enterGallery = galleryLink && route.contains(galleryLink) && location.hash === '#/gallery';
    galleryLink = null;
    return enterGallery;
  }
  function enterGallery(renderRoute) {
    if (motion.matches || !route.animate) return renderRoute();

    stopMotion();
    const rect = route.getBoundingClientRect();
    const old = route.cloneNode(false);
    old.inert = true;
    old.style.cssText = `position:fixed;top:${rect.top}px;left:${rect.left}px;width:${rect.width}px;height:${rect.height}px;pointer-events:none;z-index:1000`;
    old.append(...route.childNodes);
    renderRoute();
    route.after(old);
    outgoing = old;
    const exit = move(
      old,
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'perspective(1400px) translate3d(-22vw,3vh,-240px) rotateY(9deg)' },
      ],
      560,
    );
    const remove = () => {
      old.remove();
      if (outgoing === old) outgoing = null;
    };
    exit.finished.then(remove, remove);
    move(
      route,
      [
        { opacity: 0, translate: '16vw -3vh', scale: '.88' },
        { opacity: 1, translate: '0px 0px', scale: '1' },
      ],
      640,
    );
    const stage = $('.orbit-stage');
    if (stage)
      move(
        stage,
        [
          { translate: '7vw 0', scale: '.91' },
          { translate: '0px 0px', scale: '1' },
        ],
        700,
        100,
      );
  }
  function clearFlight(flight) {
    if (!flight || flight !== activeFlight) return;
    clearTimeout(flight.timeout);
    flight.hero.removeEventListener('portraitsettled', flight.release);
    flight.clone.remove();
    flight.hero.style.visibility = flight.visibility;
    activeFlight = null;
  }
  function stopMotion() {
    outgoing?.remove();
    outgoing = null;
    clearFlight(activeFlight);
    running.forEach((a) => a.cancel());
    running.clear();
    $('[data-flight-disc]')?.remove();
  }
  motion.addEventListener('change', stopMotion);
  function move(el, frames, duration, delay = 0) {
    const a = el.animate(frames, {
      duration,
      delay,
      fill: 'backwards',
      easing: 'cubic-bezier(.42,0,.18,1)',
    });
    running.add(a);
    a.onfinish = a.oncancel = () => running.delete(a);
    return a;
  }
  const offset = (a, b) =>
    `${a.x - b.x + (a.width - b.width) / 2}px ${a.y - b.y + (a.height - b.height) / 2}px`;
  function transition(renderPage) {
    const source = $('.hero, .profile-portrait img');
    const portrait = activeFlight?.clone || source;
    const back = location.hash === '#/oc' && !!$('.profile-portrait');
    if (back && !ids.includes(history.state?.folioChoice)) selected = Number(route.classList.contains('hui'));
    const entering = $('.folio-main .hero') && /^#\/oc\/(nora|hui)$/.test(location.hash);
    if (!portrait || motion.matches || (!back && !entering)) {
      stopMotion();
      return renderPage();
    }
    // Capture live bounds before cancelling an interrupted trip.
    const from = portrait.getBoundingClientRect();
    const ready = !!activeFlight || portrait.dataset.portraitState === 'ready';
    const circle = $('.disc,[data-flight-disc]');
    const start = circle?.getBoundingClientRect();
    const paint = circle && getComputedStyle(circle).backgroundImage;
    const alpha = circle ? getComputedStyle(circle).opacity : '0';
    stopMotion();
    returning = back;
    try {
      renderPage();
    } finally {
      returning = false;
    }
    const hero = $(back ? '.hero' : '.profile-portrait img');
    if (!hero || hero.src !== portrait.src || !ready || hero.dataset.portraitState === 'failed') return;
    const to = hero.getBoundingClientRect();
    if (!to.width || !from.width || from.bottom < 0) return;
    const ratio = portrait.naturalWidth / portrait.naturalHeight || 1;
    const size = (r) => Math.min(r.width / ratio, r.height);
    if (!size(from) || !size(to)) return;
    const clone = portrait.cloneNode(false);
    if (!clone.complete || !clone.naturalWidth) return;
    clone.removeAttribute('id');
    delete clone.dataset.portraitState;
    clone.className = '';
    clone.dataset.flightPortrait = '';
    clone.setAttribute('aria-hidden', 'true');
    clone.style.cssText = `position:fixed;left:${to.x}px;top:${to.y}px;width:${to.width}px;height:${to.height}px;
      max-width:none;max-height:none;object-fit:contain;overflow:visible;clip-path:none;pointer-events:none;
      z-index:2147483647;filter:${getComputedStyle(hero).filter}`;
    document.body.append(clone);
    const trip = (activeFlight = { clone, hero, visibility: hero.style.visibility });
    hero.style.visibility = 'hidden';
    const travel = move(
      clone,
      [
        { translate: offset(from, to), scale: String(size(from) / size(to)) },
        { translate: '0px 0px', scale: '1' },
      ],
      850,
    );
    const release = (trip.release = () => clearFlight(trip));
    travel.finished.then(() => {
      if (activeFlight !== trip) return;
      if (hero.dataset.portraitState !== 'loading') return release();
      // Keep the landed portrait visible until the replacement can paint.
      hero.addEventListener('portraitsettled', release, { once: true });
      trip.timeout = setTimeout(release, 5000);
    }, release);
    if (back) {
      const disc = $('.disc');
      const end = disc.getBoundingClientRect();
      move(
        disc,
        [
          {
            translate: offset(start || from, end),
            scale: String(start ? start.width / end.width : 0.28),
            opacity: alpha,
          },
          { translate: '0px 0px', scale: '1', opacity: 1 },
        ],
        850,
      );
    } else if (start) {
      const disc = document.createElement('div');
      disc.dataset.flightDisc = '';
      disc.style.cssText = `position:absolute;pointer-events:none;border-radius:50%;width:${start.width}px;height:${start.height}px;background:${paint};left:50%;top:50%;transform:translate(-50%,-50%);opacity:0`;
      hero.before(disc);
      const end = disc.getBoundingClientRect();
      const flight = move(
        disc,
        [
          { translate: offset(start, end), scale: '1', opacity: alpha },
          { translate: '0px 0px', scale: '.28', opacity: 0 },
        ],
        800,
      );
      flight.addEventListener('finish', () => disc.remove());
    }
    const groups = back
      ? ['.intro h1', '.choices,.tag', '.intro p,.cta']
      : ['.profile-copy h1', '.profile-copy dl,.route-kicker', '.profile-story,.portrait-archive'];
    groups.forEach((selector, i) =>
      route.querySelectorAll(selector).forEach((el) => {
        move(
          el,
          [
            { opacity: 0, translate: `${back ? 72 : -72}px 24px` },
            { opacity: 1, translate: '0px 0px' },
          ],
          530,
          140 + i * 95,
        );
      }),
    );
  }
  const ids = ['nora', 'hui'];
  const $ = (selector) => route.querySelector(selector);

  function render() {
    route.classList.add('characters-page', 'folio');
    document.title = '野狐云集 · 野猫隳良田';
    route.innerHTML = `
      <header>
        <a class="brand" href="#/" aria-label="返回首页"><img src="assets/fox-logo-cropped.svg" alt="">Norafox</a>
        <nav><a href="#/">← 返回</a><a href="#/gallery">稿件</a><a href="#/notes">随笔</a></nav>
      </header>
      <div class="folio-main">
        <div class="stage"><div class="disc" aria-hidden="true"><i></i><i></i></div>
          <img class="hero" draggable="false" alt="">
          <img class="leaf" alt=""><img class="leaf b" alt=""><img class="leaf c" alt="">
        </div>
          <div class="choices" role="group" aria-label="选择角色">
            <button type="button"><img src="assets/brand-maple.svg" alt="">野良</button>
            <button type="button"><img src="assets/hui-leaf.svg" alt="">回回</button>
          </div>
        <div class="intro"><div class="bio" aria-live="polite"><div class="tag"></div><h1></h1><div class="summary"><p></p><p aria-hidden="true"></p></div><a class="cta">角色档案</a></div>
        </div>
        <div class="side"></div>
      </div>`;

    function enter(el, x = 0, y = 24) {
      if (motion.matches) return;
      el.getAnimations().forEach((animation) => animation.cancel());
      el.animate(
        [
          { opacity: 0, transform: `translate(${x}px,${y}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 780, easing: 'cubic-bezier(.23,1,.32,1)' },
      );
    }
    function cover(i, direction = 1) {
      if (activeFlight) stopMotion();
      selected = i;
      const id = ids[i],
        c = profiles[id];
      if (location.hash === '#/oc' && history.state?.folioChoice !== id) {
        history.replaceState({ ...history.state, folioChoice: id }, '');
      }
      $('.folio-main').classList.toggle('hui', !!i);
      const leafSrc = i ? 'assets/hui-leaf.svg' : 'assets/brand-maple.svg';
      route.querySelectorAll('.leaf').forEach((leaf) => (leaf.src = leafSrc));
      const hero = $('.hero');
      showPortrait(hero, c.hero, c.name).then(() => {
        if (!route.contains(hero) || selected !== i || hero.dataset.portraitState !== 'ready') return;
        const warm = () => {
          if (route.contains(hero) && selected === i) warmPortrait(profiles[ids[1 - i]].hero);
        };
        if (window.requestIdleCallback) requestIdleCallback(warm);
        else setTimeout(warm, 0);
      });
      $('.side').textContent = c.label;
      route
        .querySelectorAll('.choices button')
        .forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      $('.tag').textContent = (i ? 'HUIHUI' : 'NORA') + '　/　0' + (i + 1);
      const seal = document.createElement('span');
      seal.textContent = i ? '赤狐' : '白狐';
      const name = document.createElement('em');
      name.textContent = c.name;
      $('h1').replaceChildren(name, seal);
      route.querySelectorAll('.summary p').forEach((p, j) => {
        const summary = profiles[ids[j ? 1 - i : i]].text?.[0]?.split('。')[0].trim();
        p.textContent = summary ? summary + '。' : '';
      });
      $('.cta').href = '#/oc/' + id;
      if (!returning) {
        enter($('.hero'), direction * 32, 0);
        enter($('.bio'));
      }
    }
    const saved = ids.indexOf(history.state?.folioChoice);
    cover(saved < 0 ? selected : saved);

    function choose(i, direction) {
      if (i === selected) return;
      cover(i, direction);
    }
    route.querySelectorAll('.choices button').forEach((button, i) => {
      const warmChoice = () => { if (selected !== i) warmPortrait(profiles[ids[i]].hero); };
      button.addEventListener('pointerenter', warmChoice);
      button.addEventListener('focus', warmChoice);
      button.addEventListener('pointerdown', warmChoice);
      button.onclick = () => choose(i, i ? 1 : -1);
      button.onkeydown = (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const other = route.querySelectorAll('.choices button')[1 - i];
        other.focus();
        other.click();
      };
    });
    const stage = $('.stage');
    let start;
    stage.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      start = e;
      stage.setPointerCapture(e.pointerId);
    };
    stage.onpointercancel = () => (start = null);
    stage.onpointerup = (e) => {
      if (start?.pointerId !== e.pointerId) return;
      const dx = e.clientX - start.clientX,
        dy = e.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(48, 2 * Math.abs(dy))) choose(1 - selected, -Math.sign(dx));
    };
  }
  return { render, transition, takeGalleryLink, enterGallery, stopMotion };
});
})();
