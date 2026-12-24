/* Norafox-Bento 二级页面与路由模块：角色档案、风铃、大图浮起、双模式稿件展厅、随笔与动态狐狸指针 */
(() => {
  const { $, reduced, dialog } = window.NorafoxCore;
  const notes = (window.FOX_CONTENT?.posts || []).filter((n) => n.published !== false);

  const portraitRequests = new WeakMap();
  const warmed = new Set();
  function warmPortrait(src) {
    const connection = navigator.connection;
    if (!src || warmed.has(src) || warmed.size >= 2 || document.hidden ||
        connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    warmed.add(src);
    const image = new Image();
    image.fetchPriority = 'low';
    image.addEventListener('error', () => warmed.delete(src), { once: true });
    image.src = src;
  }

  function showPortrait(image, src, name) {
    const request = {};
    portraitRequests.set(image, request);
    let status = image.nextElementSibling;
    if (!status?.classList.contains('portrait-status')) {
      status = document.createElement('span');
      status.className = 'portrait-status';
      status.setAttribute('role', 'status');
      image.after(status);
    }
    image.dataset.portraitState = 'loading';
    image.alt = name;
    status.textContent = `${name} · 加载中`;
    image.fetchPriority = 'high';
    image.src = src;
    const settle = (ready) => {
      if (!image.isConnected || portraitRequests.get(image) !== request) return;
      image.dataset.portraitState = ready ? 'ready' : 'failed';
      status.textContent = ready ? '' : `${name} · 暂无法显示`;
      image.dispatchEvent(new Event('portraitsettled'));
    };
    if (image.decode) return image.decode().then(() => settle(true), () => settle(false));
    return new Promise((resolve) => {
      const finish = () => {
        image.removeEventListener('load', finish);
        image.removeEventListener('error', finish);
        settle(image.naturalWidth > 0);
        resolve();
      };
      if (image.complete) finish();
      else {
        image.addEventListener('load', finish);
        image.addEventListener('error', finish);
      }
    });
  }

  function afterFirstPaint(callback) {
    requestAnimationFrame(() => requestAnimationFrame(callback));
  }

const createFoxPages = ({ route, routeNav, collection, esc, hideCursor }) => {
  /* 第五版：角色、风铃与可归位的稿件浏览器。 */
  const profiles = window.FOX_CONTENT.characters;
  let lifted = false,
    disposeLift = () => {};
  const forestCache = new Map();
  function forestDrawing(kind) {
    if (forestCache.has(kind)) return forestCache.get(kind);
    let seed = 31;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    let wood = '';
    const maple =
      'M0 -18 L4 -7 9 -11 8 -1 18 -8 14 2 19 4 7 12 2 11 1 20 -1 20 -2 11 -7 12 -19 4 -14 2 -18 -8 -8 -1 -9 -11 -4 -7Z';
    for (let layer = 0; layer < 3; layer++) {
      let trees = '';
      for (let i = 0; i < 7; i++) {
        let x = i * 230 - 100 + rand() * 140,
          y = 230 + rand() * 170,
          h = 650 - y,
          w = layer * 2 + 6;
        trees += `<path d="M${x - 10} 790 Q${x + 18} ${y + 220} ${x} ${y}" fill="none" stroke="${kind === 'nora' ? '#536c70' : '#243f36'}" stroke-width="${w}"/>`;
        for (let j = 0; j < 5; j++) {
          let dir = j % 2 ? 1 : -1,
            bx = x + dir * (65 + rand() * 105),
            by = y - 35 + rand() * 125;
          trees += `<path d="M${x} ${y + 190 - j * 27} Q${x + dir * 25} ${by + 45} ${bx} ${by}" fill="none" stroke="${kind === 'nora' ? '#526b6e' : '#284b3b'}" stroke-width="${w * 0.36}"/>`;
          for (let k = 0; k < 22; k++) {
            let lx = bx + (rand() - 0.5) * 125,
              ly = by + (rand() - 0.5) * 100,
              scale = 0.3 + rand() * 0.5;
            trees +=
              kind === 'nora'
                ? `<image href="assets/maple-six.svg" x="-20" y="-20" width="40" height="40" transform="translate(${lx} ${ly}) rotate(${rand() * 360}) scale(${scale})"/>`
                : `<ellipse cx="${lx}" cy="${ly}" rx="${8 + rand() * 12}" ry="${3 + rand() * 6}" fill="${['#294d37', '#426b44', '#70824c', '#55754b'][k % 4]}" transform="rotate(${rand() * 100} ${lx} ${ly})"/>`;
          }
        }
      }
      wood += `<g opacity="${[0.16, 0.28, 0.62][layer]}" ${layer === 0 ? 'filter="url(#forest-blur)"' : ''}>${trees}</g>`;
    }
    const drawing = `<svg class="forest-drawing" viewBox="0 0 1440 850" preserveAspectRatio="xMidYMid slice"><defs><filter id="forest-blur"><feGaussianBlur stdDeviation="3"/></filter></defs>${wood}</svg>`;
    forestCache.set(kind, drawing);
    return drawing;
  }
  function forestScene(kind) {
    return `<div class="forest-scene ${kind}" aria-hidden="true"><div class="forest-sun"></div><div class="forest-mist"></div><div class="forest-ground"></div><div class="forest-rays"></div>${Array.from({ length: 16 }, (_, i) => `<b class="forest-speck" style="left:${(i * 7) % 100}%;top:${(i * 23) % 100}%;animation-delay:-${i * 1.7}s"></b>`).join('')}</div>`;
  }
  function renderProfile(id) {
    const p = profiles[id];
    route.classList.add('character-profile', id);
    document.title = p.name + ' · 野狐云集';
    route.innerHTML =
      forestScene(id) +
      routeNav('CHARACTER / ' + p.name, '#/oc') +
      `<section class="profile-main"><div class="profile-portrait"><span class="profile-seal">${esc(p.label)}</span><img alt="" draggable="false"></div><article class="profile-copy"><span class="route-kicker">野狐云集 / ${id === 'nora' ? '01' : '02'}</span><h1>${esc(p.name)}</h1><dl><div><dt>姓名</dt><dd>${esc(p.name)}</dd></div><div><dt>种族</dt><dd>${esc(p.species)}</dd></div><div><dt>生日</dt><dd>${esc(p.birthday)}</dd></div><div><dt>喜好</dt><dd>${esc(p.likes)}</dd></div></dl><div class="profile-story">${(p.text ?? []).map((t) => '<p>' + esc(t) + '</p>').join('')}</div></article></section><section class="portrait-archive"><header><div><small>PORTRAITS / FRAGMENTS</small><h2>关于${esc(p.name)}的片刻</h2></div><button class="pill strip-pause" aria-pressed="false">暂停流动 Ⅱ</button></header><div class="portrait-strip" tabindex="0" aria-label="${esc(p.name)}稿件横向展示"><div class="portrait-track">${[0, 1, 2].map((rep) => `<div class="portrait-group" ${rep !== 1 ? 'aria-hidden="true"' : ''}>${p.images.map((src, i) => `<button class="portrait-item" ${rep !== 1 ? 'tabindex="-1"' : ''} aria-label="查看${esc(p.name)}稿件${i + 1}"><img src="${src}" loading="lazy" decoding="async" fetchpriority="low" alt="${esc(p.name)}稿件 ${i + 1}" draggable="false"><span>${String(i + 1).padStart(2, '0')} / ${esc(p.name)}</span></button>`).join('')}</div>`).join('')}</div></div></section>`;
    showPortrait(route.querySelector('.profile-portrait img'), p.hero, p.name + '立绘');
    const sun = route.querySelector('.forest-sun');
    afterFirstPaint(() => {
      if (route.contains(sun)) sun.insertAdjacentHTML('afterend', forestDrawing(id));
    });
    const strip = route.querySelector('.portrait-strip'),
      track = strip.firstElementChild,
      group = track.firstElementChild,
      pause = route.querySelector('.strip-pause');
    let flow = 0,
      speed = 18,
      paused = reduced.matches,
      drag = null,
      moved = false,
      raf,
      last = performance.now();
    function pauseUI() {
      pause.textContent = paused ? '继续流动 ▶' : '暂停流动 Ⅱ';
      pause.setAttribute('aria-pressed', paused);
    }
    pauseUI();
    pause.onclick = () => {
      paused = !paused;
      pauseUI();
    };
    let width = group.offsetWidth + 20;
    const observer = new ResizeObserver(() => (width = group.offsetWidth + 20));
    observer.observe(group);
    function tick(now) {
      let dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      if (!document.hidden && !lifted && !drag) {
        speed += (18 - speed) * (1 - Math.exp(-dt));
        if (!paused) flow += speed * dt;
      }
      let w = width;
      if (w) {
        flow = ((flow % w) + w) % w;
        track.style.transform = `translate3d(${-flow - w}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const wheel = (e) => {
      if (lifted) return;
      e.preventDefault();
      let d = e.deltaX || e.deltaY;
      flow += d * 0.6;
      speed = Math.max(-600, Math.min(600, speed + d));
    };
    strip.addEventListener('wheel', wheel, { passive: false });
    strip.onpointerdown = (e) => {
      if (e.button !== 0 || lifted) return;
      drag = { id: e.pointerId, x: e.clientX, start: e.clientX, t: performance.now(), v: 0 };
      moved = false;
    };
    const move = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const now = performance.now(),
        dx = e.clientX - drag.x;
      flow -= dx;
      drag.v = (-dx / Math.max(8, now - drag.t)) * 1000;
      drag.x = e.clientX;
      drag.t = now;
      if (Math.abs(e.clientX - drag.start) > 5) moved = true;
    };
    const up = () => {
      if (drag) {
        speed = Math.max(-600, Math.min(600, drag.v));
        drag = null;
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    strip.onkeydown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        flow += e.key === 'ArrowRight' ? 180 : -180;
      }
    };
    strip.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          if (moved) {
            moved = false;
            return;
          }
          liftArtwork(b.querySelector('img'), b);
        }),
    );
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }
  function renderChimes() {
    route.classList.add('chimes-page');
    document.title = '在别处找到我 · 野猫隳良田';
    const links = [...document.querySelectorAll('.bento .social')].map((a) => ({
      url: a.href,
      name: a.querySelector('strong').textContent,
      account: a.querySelector('small').textContent,
      icon: a.querySelector('svg')?.outerHTML || '',
    }));
    links.push({
      url: 'mailto:yeliang0602@gmail.com',
      name: 'Email',
      account: 'yeliang0602@gmail.com',
      icon: '<span class="mail-mark">✉</span>',
    });
    route.innerHTML =
      routeNav('ELSEWHERE') +
      '<header class="chimes-title"><small>LET THE WIND CARRY A HELLO</small><h1>风经过，也遇见你。</h1><p>在别处找到我</p></header><div class="chime-rack"><svg class="chime-rope" viewBox="0 0 1200 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 15 Q600 190 1200 15"/></svg>' +
      links
        .map(
          (a, i) =>
            `<a class="chime" href="${esc(a.url)}" ${a.url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'} style="--i:${i};--drop:${[42, 77, 88, 77, 42][i]}px;--chime-color:${['#292e32', '#65b8c4', '#e7bd51', '#d95643', '#edddbc'][i]}"><span class="chime-thread"></span><span class="chime-bell"><i></i></span><span class="chime-cord"></span><span class="chime-tag">${a.icon}<strong>${esc(a.name)}</strong><small>${esc(a.account)}</small><b>↗</b></span></a>`,
        )
        .join('') +
      '</div>';
    route.querySelectorAll('.chime').forEach((a) => {
      a.onpointermove = (e) => {
        if (reduced.matches) return;
        let r = a.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - 0.5,
          y = (e.clientY - r.top) / r.height - 0.5;
        a.style.transform = `perspective(800px) rotateZ(${x * 3}deg) rotateY(${x * 12}deg) rotateX(${-y * 7}deg)`;
      };
      a.onpointerleave = () =>
        (a.style.transform = 'perspective(800px) rotateZ(0deg) rotateY(0deg) rotateX(0deg)');
    });
  }
  function liftArtwork(img, from, onLift = () => {}, onReturn = () => {}) {
    if (lifted) return;
    lifted = true;
    hideCursor();
    let closing = false;
    const original = img.getBoundingClientRect(),
      panel = document.createElement('div');
    panel.className = 'art-lift';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', img.alt || '稿件展示');
    const clone = img.cloneNode();
    clone.className = 'lift-image';
    clone.style.objectFit = getComputedStyle(img).objectFit;
    clone.style.objectPosition = getComputedStyle(img).objectPosition;
    clone.draggable = false;
    panel.innerHTML =
      '<button class="lift-close" aria-label="放回稿件">放回稿件 ↙</button><p>ESC / 点击空白处放回</p>';
    panel.append(clone);
    const caption = document.createElement('div');
    caption.className = 'lift-caption';
    const title = document.createElement('span');
    title.className = 'lift-title';
    title.textContent = img.dataset.artTitle || img.alt || '';
    caption.append(title);
    if (img.dataset.artMeta) {
      const meta = document.createElement('span');
      meta.className = 'lift-meta';
      meta.textContent = img.dataset.artMeta;
      caption.append(meta);
    }
    panel.append(caption);
    document.body.append(panel);
    let ancestors = [document.querySelector('#home'), document.querySelector('.topbar'), route].filter(
      Boolean,
    );
    ancestors.forEach((el) => (el.inert = true));
    let oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const angleOf = (el) => {
      let a = 0;
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        let t = getComputedStyle(n).transform;
        if (t && t !== 'none') {
          let m = new DOMMatrix(t);
          a += (Math.atan2(m.b, m.a) * 180) / Math.PI;
        }
      }
      return a;
    };
    const sourceAngle = angleOf(img);
    const rectStyle = (r) => ({
      left: r.left + 'px',
      top: r.top + 'px',
      width: r.width + 'px',
      height: r.height + 'px',
    });
    const fit = () => {
      let scale = Math.min(
        (innerWidth * 0.87) / img.naturalWidth,
        (innerHeight - 130) / img.naturalHeight,
      );
      return {
        left: (innerWidth - img.naturalWidth * scale) / 2,
        top: 55 + (innerHeight - 130 - img.naturalHeight * scale) / 2,
        width: img.naturalWidth * scale,
        height: img.naturalHeight * scale,
      };
    };
    Object.assign(clone.style, rectStyle(fit()));
    from.classList.add('art-is-lifted');
    onLift();
    panel.classList.add('shown');
    clone.animate(
      [
        { ...rectStyle(original), transform: `rotate(${sourceAngle}deg)` },
        { ...rectStyle(fit()), transform: 'rotate(0deg)' },
      ],
      { duration: reduced.matches ? 0 : 650, easing: 'cubic-bezier(.2,.8,.18,1)' },
    );
    panel.querySelector('button').focus();
    const dispose = () => {
      if (!panel.isConnected) return;
      panel.remove();
      from.classList.remove('art-is-lifted');
      ancestors.forEach((el) => (el.inert = false));
      document.body.style.overflow = oldOverflow;
      lifted = false;
      document.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
      disposeLift = () => {};
    };
    const close = async () => {
      if (closing) return;
      closing = true;
      onReturn();
      await new Promise((r) => setTimeout(r, reduced.matches ? 0 : 620));
      if (!panel.isConnected) return;
      const bounds = img.getBoundingClientRect(),
        ang = (angleOf(img) * Math.PI) / 180,
        co = Math.abs(Math.cos(ang)),
        si = Math.abs(Math.sin(ang)),
        den = co * co - si * si;
      let w = bounds.width,
        h = bounds.height;
      if (Math.abs(den) > 0.2) {
        w = (bounds.width * co - bounds.height * si) / den;
        h = (bounds.height * co - bounds.width * si) / den;
      }
      const target = {
        left: bounds.x + (bounds.width - w) / 2,
        top: bounds.y + (bounds.height - h) / 2,
        width: w,
        height: h,
      };
      panel.classList.remove('shown');
      await clone.animate(
        [
          { ...rectStyle(clone.getBoundingClientRect()), transform: 'rotate(0deg)' },
          { ...rectStyle(target), transform: `rotate(${angleOf(img)}deg)` },
        ],
        { duration: reduced.matches ? 0 : 600, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' },
      ).finished;
      if (!panel.isConnected) return;
      dispose();
      from.focus({ preventScroll: true });
    };
    const key = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        panel.querySelector('button').focus();
      }
    };
    const resize = () => Object.assign(clone.style, rectStyle(fit()));
    document.addEventListener('keydown', key);
    window.addEventListener('resize', resize);
    panel.querySelector('button').onclick = close;
    panel.onclick = (e) => {
      if (e.target === panel) close();
    };
    disposeLift = () => {
      if (!closing) onReturn();
      dispose();
    };
  }
  return {
    profiles,
    renderProfile,
    renderChimes,
    liftArtwork,
    get lifted() {
      return lifted;
    },
    disposeLift: () => disposeLift(),
  };
};

const startNorafox = (createFolio) => {
  /* 可编辑内容：改标题、图片路径、说明即可添加稿件；请补上画师署名。 */
  const collection = window.FOX_CONTENT.artworks.filter((a) => a.visible !== false);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const route = document.createElement('main');
  route.className = 'route-page';
  route.hidden = true;
  document.body.append(route);
  const routeNav = (label, back = '#/') =>
    `<nav class="route-nav"><a href="#/"><img class="brand-leaf" src="assets/brand-maple.svg" alt="枫叶"><strong>YELIANG / ${esc(label)}</strong></a><a class="route-back" href="${back}">← ${back === '#/' ? '返回主页' : back === '#/oc' ? '返回野狐云集' : '返回随笔'}</a></nav>`;
  let cleanup = () => {};
  const pages = createFoxPages({ route, routeNav, collection, esc, hideCursor });
  const { profiles, renderProfile, renderChimes, liftArtwork } = pages;
  const folio = createFolio(route, profiles, { showPortrait, warmPortrait });
  const characterLink = $('#character');
  const warmFolio = () => warmPortrait(profiles.nora.hero);
  characterLink.addEventListener('pointerenter', warmFolio);
  characterLink.addEventListener('focusin', warmFolio);
  characterLink.addEventListener('pointerdown', warmFolio);
  const warmHome = () => {
    const warm = () => { if (route.hidden) warmFolio(); };
    if (window.requestIdleCallback) requestIdleCallback(warm);
    else afterFirstPaint(warm);
  };
  if (document.readyState === 'complete') warmHome();
  else window.addEventListener('load', warmHome, { once: true });
  function renderRoute() {
    pages.disposeLift();
    cleanup();
    cleanup = () => {};
    if (dialog.open) dialog.close();
    let path = location.hash.replace(/^#\/?/, '');
    const isHome = !path || path === 'home';
    document.body.classList.toggle('subpage', !isHome);
    route.hidden = isHome;
    if (isHome) {
      route.innerHTML = '';
      route.className = 'route-page';
      document.title = 'Yeliang · 此间有狐';
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    route.className = 'route-page';
    if (path === 'gallery') {
      renderGallery();
    } else if (path === 'oc') {
      folio.render();
    } else if (path.startsWith('oc/') && Object.hasOwn(profiles, path.split('/')[1])) {
      cleanup = renderProfile(path.split('/')[1]);
    } else if (path === 'links') {
      renderChimes();
    } else if (path.startsWith('notes/')) {
      const n = notes.find((n) => n.slug === path.split('/')[1]);
      if (n) renderReading(n);
      else renderNotes();
    } else renderNotes();
    window.scrollTo({ top: 0, behavior: 'instant' });
    route.tabIndex = -1;
    route.focus({ preventScroll: true });
  }
  function renderNotes() {
    route.classList.add('notes-page');
    route.innerHTML =
      routeNav('JOURNAL') +
      '<div class="notes-watermark" aria-hidden="true">FoxingLife.</div><div class="notes-ornaments" aria-hidden="true"><img class="orn-knot" src="assets/ornament-knot.svg" alt=""><img class="orn-jade" src="assets/ornament-jade.svg" alt=""><img class="orn-bell" src="assets/ornament-bell.svg" alt=""><img class="orn-mask" src="assets/ornament-mask.svg" alt=""></div><section class="notes-index"><span class="route-kicker">NOTES / LITTLE THOUGHTS</span><h1>狐言狐语</h1><p>随笔，狐与狐的日常</p>' +
      notes
        .map(
          (n, i) =>
            `<a class="note-row" href="#/notes/${esc(n.slug)}"><span>${String(i + 1).padStart(2, '0')}<br>${esc(n.date)}</span><div><h2>${esc(n.title)}</h2><p>${esc(n.subtitle)}</p></div><b>↗</b></a>`,
        )
        .join('') +
      '</section>';
    document.title = '随笔目录 · Yeliang';
  }
  function renderReading(n) {
    route.classList.add('reading-page');
    route.innerHTML =
      routeNav('READING', '#/notes') +
      '<div class="notes-watermark" aria-hidden="true">FoxingLife.</div>' +
      `<div class="reading-title"><h1>${esc(n.title)}</h1><small>${esc(n.subtitle)}</small><p class=article-note>${esc(n.date)}${n.note ? ' · ' + esc(n.note) : ''}</p></div><article class="reading-layout" lang="${n.lang || 'zh-CN'}" aria-label="${esc(n.title)}">` +
      n.columns
        .map(
          (col, i) =>
            '<div class="reading-column">' +
            '' +
            col
              .map(
                (s) =>
                  `<section>${s.heading ? `<h2>${esc(s.heading)}</h2>` : ''}${s.paragraphs.map((p) => (/^\d+\.$/.test(p) ? `<h2>${esc(p)}</h2>` : `<p>${esc(p)}</p>`)).join('')}</section>`,
              )
              .join('') +
            (i === 1
              ? '<div class="reading-label">END / 感谢阅读</div><a class="reading-end" href="#/notes">返回随笔目录 ↗</a>'
              : '') +
            '</div>',
        )
        .join('') +
      '</article>';
    document.title = n.title + ' · Yeliang';
  }
  function renderGallery() {
    route.classList.add('gallery-page');
    document.title = '稿件展厅 · Yeliang';
    if (!collection.length) {
      route.innerHTML =
        routeNav('COLLECTION') +
        '<section class=route-intro><h1>稿件展示</h1><p>新的片刻，正在准备中。</p></section>';
      return;
    }
    route.innerHTML =
      routeNav('COLLECTION') +
      '<div class="gallery-switch" role="group" aria-label="展示方式"><button data-mode="orbit" aria-pressed="true">弧形展厅</button><button data-mode="waterfall" aria-pressed="false">瀑布流</button></div><div class="gallery-word" aria-hidden="true">Artworks</div><div class="gallery-heading"><span class="route-kicker">SELECTED / ORIGINAL CHARACTER</span><h1 id="exhibitTitle"></h1><p id="exhibitType"></p><div class="waterfall-copy">将片刻收藏，<br>让故事流动。</div></div><div class="gallery-stage orbit-stage" aria-label="弧形稿件展览">' +
      collection
        .map(
          (a, i) =>
            `<button class="exhibit" data-art="${i}" aria-label="查看${esc(a.title)}"><img src="${a.image}" alt="${esc(a.title)}" decoding="async" draggable="false"><span>${String(i + 1).padStart(2, '0')} / ${esc(a.type)}</span></button>`,
        )
        .join('') +
      '</div><div class="waterfall-stage" aria-label="瀑布流稿件展览" inert><div class="waterfall-plane">' +
      Array.from(
        { length: 3 },
        (_, col) =>
          '<div class="fall-column">' +
          [0, 1, 2]
            .map(
              (rep) =>
                '<div class="fall-group"' +
                (rep ? ' aria-hidden="true"' : '') +
                '>' +
                collection
                  .map((_, j) => {
                    let i = (j + col * 2) % collection.length,
                      a = collection[i];
                    return `<button class="fall-card" data-art="${i}" ${rep ? 'tabindex="-1"' : ''} aria-label="查看${esc(a.title)}"><img src="${a.image}" alt="${esc(a.title)}" decoding="async" draggable="false"><span>${String(i + 1).padStart(2, '0')} / ${esc(a.title)}</span></button>`;
                  })
                  .join('') +
                '</div>',
            )
            .join('') +
          '</div>',
      ).join('') +
      '</div></div><div class="gallery-bottom"><div><div class="gallery-hint">拖拽旋转 · 滚轮切换 · 点击查看</div></div><div class="gallery-controls"><button id="galleryPrev" aria-label="上一幅">←</button><span class="gallery-count" aria-live="polite"></span><button id="galleryNext" aria-label="下一幅">→</button><button id="flowPause" aria-label="暂停自动滚动" aria-pressed="false" hidden>Ⅱ</button></div></div><div class="gallery-progress"></div>';
    let liftedIndex = -1,
      gap = 0,
      gapTarget = 0;
    let mode = 'orbit',
      switching = false,
      target = 0,
      current = 0,
      velocity = 0,
      frame = 0,
      last = performance.now(),
      active = 0,
      drag = null,
      dragged = false,
      flow = 0,
      flowSpeed = 18,
      paused = reduced.matches,
      lastWheel = 0,
      switchTimer = 0;
    const cards = [...route.querySelectorAll('.exhibit')],
      orbit = route.querySelector('.orbit-stage'),
      water = route.querySelector('.waterfall-stage'),
      columns = [...route.querySelectorAll('.fall-column')],
      N = collection.length;
    const modulo = (x, n) => ((x % n) + n) % n,
      spacing = () => (innerWidth < 760 ? 255 : Math.min(430, innerWidth * 0.31));
    let labelledMode;
    function label() {
      const next = modulo(Math.round(target), N);
      if (next === active && labelledMode === mode) return;
      active = next;
      labelledMode = mode;
      let a = collection[active];
      route.querySelector('#exhibitTitle').textContent = mode === 'orbit' ? a.title : '流动的收藏';
      route.querySelector('#exhibitType').textContent =
        mode === 'orbit'
          ? [a.type, a.artist, a.caption].filter(Boolean).join(' / ')
          : 'ARTWORK / A CONTINUOUS JOURNEY';
      route.querySelector('.gallery-count').textContent =
        String(active + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
      route.querySelector('.gallery-progress').style.width = ((active + 1) / N) * 100 + '%';
      cards.forEach((c, i) => {
        c.tabIndex = i === active ? 0 : -1;
        c.setAttribute('aria-current', String(i === active));
      });
    }
    const groups = columns.map((c) => c.querySelector('.fall-group'));
    const widths = cards.map((c) => c.offsetWidth),
      heights = groups.map((g) => g.offsetHeight);
    const observer = new ResizeObserver(() => {
      cards.forEach((c, i) => (widths[i] = c.offsetWidth));
      groups.forEach((g, i) => (heights[i] = g.offsetHeight));
    });
    for (const el of [...cards, ...groups]) observer.observe(el);
    function tick(now) {
      let dt = Math.min((now - last) / 1000, 0.035);
      last = now;
      if (!document.hidden && !dialog.open) {
        gap += (gapTarget - gap) * (1 - Math.exp(-dt * 9));
        if (mode === 'orbit') {
          if (!drag && !pages.lifted && !reduced.matches) {
            target += dt * 0.035;
            label();
          }
          if (reduced.matches) {
            current = target;
            velocity = 0;
          } else {
            let k = drag ? 160 : 75,
              damping = drag ? 25 : 16;
            velocity += (target - current) * k * dt;
            velocity *= Math.exp(-damping * dt);
            current += velocity * dt;
          }
          cards.forEach((c, i) => {
            let d = modulo(i - current + N / 2, N) - N / 2;
            if (liftedIndex >= 0 && i !== liftedIndex) {
              let center = modulo(liftedIndex - current + N / 2, N) - N / 2;
              d -= Math.sign(d - center) * gap * 0.5;
            }
            const edgeEnd = Math.min(
                2.7,
                (innerWidth * 0.5 + widths[i] * 0.5) / spacing(),
                Math.max(0.35, N / 2 - 0.03),
              ),
              edgeStart = Math.max(0.15, edgeEnd - 0.75),
              edgeT = Math.max(0, Math.min(1, (Math.abs(d) - edgeStart) / (edgeEnd - edgeStart))),
              edgeFade = 1 - edgeT * edgeT * (3 - 2 * edgeT),
              far = edgeFade <= 0;
            c.style.transform = `translate(calc(-50% + ${d * spacing()}px), ${d * d * 42}px) rotate(${d * 14}deg) scale(${1 + 0.13 * Math.exp(-d * d * 3) - Math.min(0.12, Math.abs(d) * 0.035) - 0.09 * (1 - edgeFade)})`;
            c.style.zIndex = String(20 - Math.round(Math.abs(d) * 3));
            c.style.opacity = String(edgeFade);
            c.style.visibility = far ? 'hidden' : 'visible';
            c.style.pointerEvents = edgeFade < 0.12 ? 'none' : '';
          });
        } else {
          if (!drag && !pages.lifted) {
            flowSpeed += (paused ? 0 : 18 - flowSpeed) * (1 - Math.exp(-dt * 1.3));
            if (paused) flowSpeed = 0;
            flow += flowSpeed * dt;
          }
          if (!pages.lifted)
            columns.forEach((c, i) => {
              const actual = heights[i];
              if (actual)
                c.style.transform = `translate3d(0,${-modulo(flow * (0.85 + i * 0.15) + i * 150, actual) - actual}px,0)`;
            });
        }
      }
      frame = requestAnimationFrame(tick);
    }
    function step(d) {
      target = Math.round(target) + d;
      label();
    }
    route.querySelector('#galleryPrev').onclick = () => step(-1);
    route.querySelector('#galleryNext').onclick = () => step(1);
    const pause = route.querySelector('#flowPause');
    function pauseUI() {
      pause.textContent = paused ? '▶' : 'Ⅱ';
      pause.setAttribute('aria-pressed', paused);
      pause.setAttribute('aria-label', paused ? '继续自动滚动' : '暂停自动滚动');
    }
    pauseUI();
    pause.onclick = () => {
      paused = !paused;
      pauseUI();
    };
    function switchMode(next) {
      if (next === mode || switching || drag) return;
      switching = true;
      route.classList.add('gallery-transition');
      route.dataset.leaving = mode;
      switchTimer = setTimeout(
        () => {
          mode = next;
          route.dataset.mode = mode;
          orbit.inert = mode !== 'orbit';
          water.inert = mode !== 'waterfall';
          route
            .querySelectorAll('[data-mode]')
            .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
          route.querySelector('.gallery-hint').textContent =
            mode === 'orbit'
              ? '拖拽旋转 · 滚轮切换 · 点击查看'
              : '缓慢流动 · 拖拽或滚动改变速度 · 点击查看';
          route.querySelector('#galleryPrev').hidden = mode !== 'orbit';
          route.querySelector('#galleryNext').hidden = mode !== 'orbit';
          route.querySelector('.gallery-count').hidden = mode !== 'orbit';
          pause.hidden = mode === 'orbit';
          route.classList.remove('gallery-transition');
          route.classList.add('gallery-enter');
          label();
          switchTimer = setTimeout(
            () => {
              route.classList.remove('gallery-enter');
              switching = false;
            },
            reduced.matches ? 0 : 800,
          );
        },
        reduced.matches ? 0 : 460,
      );
    }
    route
      .querySelectorAll('.gallery-switch button')
      .forEach((b) => (b.onclick = () => switchMode(b.dataset.mode)));
    const wheel = (e) => {
      if (dialog.open || pages.lifted || switching || !route.classList.contains('gallery-page')) return;
      e.preventDefault();
      if (mode === 'orbit') {
        const now = performance.now();
        if (now - lastWheel > 180) {
          target += Math.max(-1, Math.min(1, (e.deltaY || e.deltaX) / 100));
          label();
          lastWheel = now;
        }
      } else {
        flow += e.deltaY * 0.42;
        flowSpeed = Math.max(-900, Math.min(900, flowSpeed + e.deltaY * 2));
      }
    };
    route.addEventListener('wheel', wheel, { passive: false });
    const key = (e) => {
      if (dialog.open || pages.lifted || switching) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        if (mode === 'orbit') step(e.key === 'ArrowRight' ? 1 : -1);
        else flow += e.key === 'ArrowRight' ? 180 : -180;
      }
    };
    window.addEventListener('keydown', key);
    function pointerDown(e) {
      if (e.button !== 0 || switching || dialog.open || pages.lifted) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        time: performance.now(),
        speed: 0,
      };
      dragged = false;
      route.classList.add('dragging');
    }
    function pointerMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      let now = performance.now(),
        dx = e.clientX - drag.x,
        dy = e.clientY - drag.y,
        dt = Math.max(8, now - drag.time) / 1000;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) dragged = true;
      if (mode === 'orbit') {
        target -= dx / spacing();
        drag.speed = -dx / spacing() / dt;
        label();
      } else {
        flow -= dy;
        drag.speed = -dy / dt;
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.time = now;
    }
    function pointerUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (mode === 'orbit') {
        target = Math.round(target + Math.max(-2, Math.min(2, drag.speed * 0.18)));
        label();
      } else flowSpeed = Math.max(-1000, Math.min(1000, drag.speed));
      drag = null;
      route.classList.remove('dragging');
    }
    for (const stage of [orbit, water]) {
      stage.addEventListener('pointerdown', pointerDown);
      stage.addEventListener('dragstart', (e) => e.preventDefault());
    }
    window.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerUp);
    function detail(i, from) {
      const img = from.querySelector('img');
      img.dataset.artTitle = collection[i].title;
      img.dataset.artMeta = [collection[i].artist, collection[i].caption].filter(Boolean).join(' · ');
      img.alt = [collection[i].title, collection[i].artist, collection[i].caption]
        .filter(Boolean)
        .join(' · ');
      if (mode === 'orbit') {
        liftedIndex = i;
        liftArtwork(
          img,
          from,
          () => {
            gapTarget = 1;
          },
          () => {
            gapTarget = 0;
            setTimeout(() => {
              liftedIndex = -1;
            }, 420);
          },
        );
      } else {
        let h = from.getBoundingClientRect().height;
        from.style.height = h + 'px';
        liftArtwork(
          img,
          from,
          () => {
            requestAnimationFrame(() => from.classList.add('gap-closed'));
          },
          () => {
            from.classList.remove('gap-closed');
            setTimeout(() => from.style.removeProperty('height'), 460);
          },
        );
      }
    }
    route.querySelectorAll('[data-art]').forEach(
      (c) =>
        (c.onclick = (e) => {
          if (dragged) {
            dragged = false;
            return;
          }
          if (switching) return;
          let i = Number(c.dataset.art);
          if (mode === 'orbit' && i !== active) {
            target += modulo(i - target + N / 2, N) - N / 2;
            label();
          } else detail(i, e.currentTarget);
        }),
    );
    route.dataset.mode = 'orbit';
    label();
    tick(performance.now());
    cleanup = () => {
      observer.disconnect();
      route.removeEventListener('wheel', wheel);
      cancelAnimationFrame(frame);
      clearTimeout(switchTimer);
      window.removeEventListener('keydown', key);
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerUp);
      window.removeEventListener('pointercancel', pointerUp);
      delete route.dataset.mode;
      delete route.dataset.leaving;
    };
  }

  $('#character').onclick = null;
  $('#viewArt').onclick = () => (location.hash = '/gallery');
  let navigationTimer, arrivalTimer;
  function navigate() {
    clearTimeout(navigationTimer);
    clearTimeout(arrivalTimer);
    document.body.classList.remove('route-leaving', 'route-arriving');
    hideCursor();
    if (folio.takeGalleryLink()) return folio.enterGallery(renderRoute);
    if (location.hash.startsWith('#/oc')) return folio.transition(renderRoute);
    folio.stopMotion();
    if (reduced.matches) return renderRoute();
    document.body.classList.add('route-leaving');
    navigationTimer = setTimeout(() => {
      renderRoute();
      document.body.classList.remove('route-leaving');
      document.body.classList.add('route-arriving');
      arrivalTimer = setTimeout(() => document.body.classList.remove('route-arriving'), 460);
    }, 160);
  }
  /* 动态 ANI：保留原始帧顺序、逐帧时长与热点。只对鼠标启用。 */
  const foxCursor = document.createElement('div');
  foxCursor.className = 'fox-cursor';
  foxCursor.setAttribute('aria-hidden', 'true');
  document.body.append(foxCursor);
  let cursorKind = 'normal',
    cursorFrame = 0,
    cursorTime = 0,
    cursorReady = false,
    cursorX = 0,
    cursorY = 0;
  Promise.all(
    Object.values(cursorData).map(
      (d) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src = d.src;
        }),
    ),
  ).then((ok) => {
    cursorReady = ok.every(Boolean);
  });
  function drawCursor() {
    const d = cursorData[cursorKind],
      f = d.seq[cursorFrame],
      hot = d.hot[f];
    foxCursor.style.backgroundImage = `url("${d.src}")`;
    foxCursor.style.backgroundSize = `${d.count * 32}px 32px`;
    foxCursor.style.backgroundPosition = `${-f * 32}px 0`;
    foxCursor.style.transform = `translate3d(${cursorX - hot[0]}px,${cursorY - hot[1]}px,0)`;
  }
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !cursorReady) return;
    if (e.buttons) {
      hideCursor();
      return;
    }
    cursorX = e.clientX;
    cursorY = e.clientY;
    const next = e.target.closest('a,button,label,input[type=range]')
      ? 'link'
      : e.target.closest('input,textarea,[contenteditable=true]')
        ? 'text'
        : 'normal';
    if (next !== cursorKind) {
      cursorKind = next;
      cursorFrame = 0;
      cursorTime = performance.now();
    }
    const parent = dialog.open ? dialog : document.body;
    if (foxCursor.parentNode !== parent) parent.append(foxCursor);
    document.documentElement.classList.add('fox-active');
    drawCursor();
  });
  function hideCursor() {
    document.documentElement.classList.remove('fox-active');
  }
  document.documentElement.addEventListener('pointerleave', hideCursor);
  window.addEventListener('blur', hideCursor);
  document.addEventListener('pointerdown', hideCursor);
  document.addEventListener('pointerup', hideCursor);
  document.addEventListener('pointercancel', hideCursor);
  document.addEventListener('dragstart', hideCursor);
  document.addEventListener('dragend', hideCursor);
  document.addEventListener('selectionchange', () => {
    if (!getSelection()?.isCollapsed) hideCursor();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hideCursor();
  });
  dialog.addEventListener('close', () => {
    document.body.append(foxCursor);
    hideCursor();
  });
  setInterval(() => {
    if (document.hidden || !document.documentElement.classList.contains('fox-active')) return;
    const d = cursorData[cursorKind];
    if (reduced.matches) {
      cursorFrame = 0;
      drawCursor();
      return;
    }
    if (performance.now() - cursorTime >= d.ms[cursorFrame]) {
      cursorFrame = (cursorFrame + 1) % d.seq.length;
      cursorTime = performance.now();
      drawCursor();
    }
  }, 16);
  window.addEventListener('hashchange', navigate);
  renderRoute();
};

  window.startNorafox = startNorafox;
})();
