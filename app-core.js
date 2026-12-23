/* Norafox-Bento 核心交互层：主题牌、农历时钟、精选稿件、音乐播放器、枫叶粒子、卡片光效、狐狸追鹅与主页装饰 */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const safeGet = (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const safeSet = (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Storage may be unavailable in restricted contexts. */
    }
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dialog = $('#detail');

  // Toast 通知
  let toastTimer = 0;
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  // 暴露给子页面模块（app-pages.js / app-folio.js）的最小公共接口
  window.NorafoxCore = { $, safeGet, safeSet, reduced, dialog, toast };

  // 全局禁止图片拖拽
  document.querySelectorAll('img').forEach((img) => {
    img.draggable = false;
  });

  // 1. 主题状态与物理双牌翻转
  let dark = safeGet('fox-theme') === 'dark';
  const themeButton = $('#themeToggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function syncThemeDom() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (themeMeta) themeMeta.content = dark ? '#121315' : '#f5f4f1';
    if (themeButton) {
      themeButton.setAttribute('aria-pressed', String(dark));
      themeButton.setAttribute(
        'aria-label',
        dark ? '当前深色模式，点击切换浅色' : '当前浅色模式，点击切换深色',
      );
    }
  }
  syncThemeDom();

  if (themeButton) {
    let themeBusy = false;
    themeButton.addEventListener('click', async () => {
      if (themeBusy) return;
      themeBusy = true;
      const outgoing = themeButton.querySelector(dark ? '.night' : '.day');
      const incoming = themeButton.querySelector(dark ? '.day' : '.night');
      const oldOut = getComputedStyle(outgoing).transform;
      const oldIn = getComputedStyle(incoming).transform;
      const outDuration = reduced.matches ? 0 : 360;

      await Promise.all([
        outgoing.animate(
          [
            { transform: oldOut },
            { transform: `${oldOut} translateX(-12px) rotateY(-12deg) translateY(-4px)` },
          ],
          { duration: outDuration, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' },
        ).finished,
        incoming.animate(
          [
            { transform: oldIn },
            { transform: `${oldIn} translateX(12px) rotateY(10deg) translateY(-8px)` },
          ],
          { duration: outDuration, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' },
        ).finished,
      ]);

      const outPose = getComputedStyle(outgoing).transform;
      const inPose = getComputedStyle(incoming).transform;
      dark = !dark;
      syncThemeDom();
      safeSet('fox-theme', dark ? 'dark' : 'light');

      outgoing.getAnimations().forEach((a) => a.cancel());
      incoming.getAnimations().forEach((a) => a.cancel());
      const outEnd = getComputedStyle(outgoing).transform;
      const inEnd = getComputedStyle(incoming).transform;
      const settleDuration = reduced.matches ? 0 : 450;

      await Promise.all([
        outgoing.animate([{ transform: outPose }, { transform: outEnd }], {
          duration: settleDuration,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        }).finished,
        incoming.animate([{ transform: inPose }, { transform: inEnd }], {
          duration: settleDuration,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        }).finished,
      ]);
      themeBusy = false;
    });
  }

  // 2. 首页精选稿件预览切换与弹窗关闭兜底
  const visibleArts = (window.FOX_CONTENT?.artworks || [])
    .filter((a) => a.visible !== false)
    .map((a) => [a.image, a.title, a.title]);
  if (!visibleArts.length) visibleArts.push(['assets/portrait.webp', '暂无稿件', '暂无稿件']);

  let artIndex = 0;
  const featuredArt = $('#featuredArt');
  const artName = $('#artName');
  const artCount = $('#artCount');
  if (featuredArt) featuredArt.src = visibleArts[0][0];

  $('#nextArt')?.addEventListener('click', () => {
    artIndex = (artIndex + 1) % visibleArts.length;
    if (featuredArt) {
      featuredArt.src = visibleArts[artIndex][0];
      featuredArt.alt = visibleArts[artIndex][2];
    }
    if (artName) artName.textContent = '稿件展示';
    if (artCount) artCount.textContent = String(artIndex + 1).padStart(2, '0');
  });

  $('#viewArt')?.addEventListener('click', () => {
    location.hash = '/gallery';
  });

  if (dialog) {
    dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        dialog.close();
      }
    });
  }

  // 3. 上海时区公历与干支农历时钟（按分钟边界对齐刷新）
  function renderClock(now = new Date()) {
    const timeZone = 'Asia/Shanghai';
    $('#time').textContent = now.toLocaleTimeString('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
    });
    const solar = now.toLocaleDateString('zh-CN', {
      timeZone,
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    });
    const lunar = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      timeZone,
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const { yearName, month, day } = Object.fromEntries(
      lunar.formatToParts(now).map((p) => [p.type, p.value]),
    );
    const d = Number(day);
    const dayName =
      d === 10
        ? '初十'
        : d === 20
          ? '二十'
          : d === 30
            ? '三十'
            : ['初', '十', '廿'][Math.floor(d / 10)] + '一二三四五六七八九'[(d % 10) - 1];
    const lunarMonth = month.replace('十一月', '冬月').replace('十二月', '腊月');
    $('#date').textContent =
      solar.replace(/\s*周/, ' 周') + (yearName ? `\n${yearName}年${lunarMonth}${dayName}` : '');
    $('#year').textContent = now.toLocaleDateString('en', { timeZone, year: 'numeric' });
  }
  function scheduleClock() {
    renderClock();
    setTimeout(scheduleClock, 60000 - (Date.now() % 60000));
  }
  scheduleClock();

  // 4. 联系卡：复制邮箱
  const copyButton = $('#copyEmail');
  if (copyButton) {
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('yeliang0602@gmail.com');
        toast('邮箱已复制');
        copyButton.textContent = '已复制 ✓';
        setTimeout(() => {
          copyButton.textContent = '复制邮箱';
        }, 1800);
      } catch {
        toast('邮箱：yeliang0602@gmail.com');
      }
    });
  }

  // 5. 本地音乐播放器（含标签解析、进度拖动、时长格式化与清空按钮）
  const audio = $('#audio');
  const playBtn = $('#play');
  const seekInput = $('#seek');
  const audioFile = $('#audioFile');
  const trackTitle = $('#trackTitle');
  const trackMeta = $('#trackMeta');
  const elapsedEl = $('#elapsed');
  const durationEl = $('#duration');
  const clearTrackBtn = $('.clear-track');
  let audioUrl = null;
  let audioGeneration = 0;

  const formatDuration = (sec) => {
    if (!Number.isFinite(sec)) return '0:00';
    return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
  };
  function refreshTimes() {
    elapsedEl.textContent = formatDuration(audio.currentTime);
    durationEl.textContent = formatDuration(audio.duration);
  }
  function syncPlayerUI() {
    const playing = !audio.paused && !audio.ended;
    playBtn.textContent = playing ? 'Ⅱ' : '▶';
    playBtn.setAttribute('aria-label', playing ? '暂停音乐' : '播放音乐');
    $('.music')?.classList.toggle('playing', playing);
  }

  audioFile?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const current = ++audioGeneration;
    audio.pause();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    audioUrl = URL.createObjectURL(file);
    audio.src = audioUrl;
    trackTitle.textContent = file.name.replace(/\.[^.]+$/, '');
    trackMeta.textContent = '';
    trackMeta.title = '';
    playBtn.disabled = false;
    seekInput.value = 0;
    seekInput.disabled = true;
    try {
      const tags = await readAudioTags(file);
      if (current !== audioGeneration) return;
      if (tags.title) trackTitle.textContent = tags.title;
      trackMeta.textContent = tags.artist || '';
      trackMeta.title = tags.artist || '';
    } catch {
      /* Untagged or unsupported formats keep filename and blank artist. */
    }
  });

  playBtn?.addEventListener('click', async () => {
    try {
      if (audio.paused) await audio.play();
      else audio.pause();
    } catch {
      toast('无法播放该音频，请换一个文件');
    }
  });

  clearTrackBtn?.addEventListener('click', () => {
    audioGeneration++;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      audioUrl = null;
    }
    audioFile.value = '';
    trackTitle.textContent = '给此刻，选一首歌。';
    trackMeta.textContent = '';
    trackMeta.title = '';
    playBtn.disabled = true;
    seekInput.disabled = true;
    seekInput.value = 0;
    syncPlayerUI();
    refreshTimes();
    toast('已清空当前播放');
  });

  audio.addEventListener('play', syncPlayerUI);
  audio.addEventListener('pause', syncPlayerUI);
  audio.addEventListener('ended', syncPlayerUI);
  audio.addEventListener('loadedmetadata', () => {
    seekInput.disabled = !Number.isFinite(audio.duration);
    refreshTimes();
  });
  audio.addEventListener('timeupdate', () => {
    if (Number.isFinite(audio.duration)) {
      seekInput.value = (audio.currentTime / audio.duration) * 100;
    }
    refreshTimes();
  });
  audio.addEventListener('emptied', refreshTimes);
  seekInput?.addEventListener('input', (e) => {
    if (Number.isFinite(audio.duration)) {
      audio.currentTime = (audio.duration * e.target.value) / 100;
    }
  });
  audio.addEventListener('error', () => {
    if (audio.src) {
      toast('音频格式不受支持，请选择其他文件');
      playBtn.disabled = true;
    }
  });

  // 6. 卡片高光与 3D 指针微倾（合并为单一 pointermove 监听，避免重复计算）
  document.querySelectorAll('.bento .card').forEach((card) => {
    let tiltFrame = 0;
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const localX = e.clientX - r.left;
        const localY = e.clientY - r.top;
        card.style.setProperty('--mx', `${localX}px`);
        card.style.setProperty('--my', `${localY}px`);
        if (!reduced.matches) {
          const rx = -((localY / r.height - 0.5) * 7);
          const ry = (localX / r.width - 0.5) * 7;
          card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
          card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        }
      });
    });
    card.addEventListener('pointerleave', () => {
      cancelAnimationFrame(tiltFrame);
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  // 7. 飘落枫叶 Canvas 粒子与「特效 · 开 / 关」开关
  let leavesOn = safeGet('fox-leaves') !== 'off' && !reduced.matches;
  const canvas = $('#leaves');
  const ctx = canvas.getContext('2d');
  const leafPath = new Path2D(
    'M0 -20 L5 -8 L9 -11 L8 -1 L19 -9 L15 1 L20 3 L8 12 L3 11 L1 21 L-1 21 L-2 11 L-8 12 L-20 3 L-15 1 L-19 -9 L-8 -1 L-9 -11 L-5 -8 Z',
  );
  let width = 0;
  let height = 0;
  let particles = [];
  let lastLeafTime = 0;
  let leafRaf = 0;

  function resizeLeaves() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles = Array.from({ length: width < 650 ? 5 : 10 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      s: 0.48 + Math.random() * 0.34,
      r: Math.random() * 6,
      v: 17 + Math.random() * 20,
      a: Math.random() * 6,
      c: Math.random() > 0.2 ? '#d83b30' : '#dba821',
    }));
  }

  function stepLeaves(t) {
    if (!leavesOn || reduced.matches) {
      ctx.clearRect(0, 0, width, height);
      leafRaf = 0;
      return;
    }
    const dt = Math.min(0.05, (t - lastLeafTime) / 1000 || 0);
    lastLeafTime = t;
    ctx.clearRect(0, 0, width, height);
    if (!document.hidden) {
      for (const p of particles) {
        p.y += p.v * dt;
        p.x += Math.sin(t * 0.0003 + p.a) * 9 * dt;
        p.r += dt * 0.2;
        if (p.y > height + 20) {
          p.y = -25;
          p.x = Math.random() * width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.scale(p.s * Math.cos(t * 0.0005 + p.a), p.s);
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = p.c;
        ctx.fill(leafPath);
        ctx.restore();
      }
    }
    leafRaf = requestAnimationFrame(stepLeaves);
  }

  function syncLeavesUI() {
    const toggle = $('#leafToggle');
    if (toggle) {
      toggle.textContent = leavesOn ? '特效 · 开' : '特效 · 关';
      toggle.setAttribute('aria-pressed', String(leavesOn));
    }
    if (leavesOn && !leafRaf) {
      lastLeafTime = performance.now();
      leafRaf = requestAnimationFrame(stepLeaves);
    }
  }

  resizeLeaves();
  syncLeavesUI();
  window.addEventListener('resize', resizeLeaves);
  $('#leafToggle')?.addEventListener('click', () => {
    leavesOn = !leavesOn;
    safeSet('fox-leaves', leavesOn ? 'on' : 'off');
    syncLeavesUI();
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      leavesOn = false;
      syncLeavesUI();
    }
  });

  // 8. 联系卡低多边形赤狐追鹅 SVG 动画（子页面/隐藏标签时自动暂停）
  const chaseHost = $('.fox-chase');
  if (chaseHost) {
    chaseHost.innerHTML =
      '<svg viewBox="0 0 620 150" role="img" aria-label="赤狐奔跑追逐飞翔的大鹅"><defs><pattern id="paw-trail" width="65" height="150" patternUnits="userSpaceOnUse"><g fill="#f6dbaf" opacity=".55"><g transform="translate(15 118)"><ellipse rx="3.5" ry="2.8"/><circle cx="5" cy="-3" r="1.5"/><circle cx="6" cy="0" r="1.5"/><circle cx="5" cy="3" r="1.5"/></g><g transform="translate(43 125)"><ellipse rx="3.5" ry="2.8"/><circle cx="5" cy="-3" r="1.5"/><circle cx="6" cy="0" r="1.5"/><circle cx="5" cy="3" r="1.5"/></g></g></pattern><linearGradient id="trail-fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".6" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity=".25"/></linearGradient><mask id="trail-mask"><rect width="198" height="150" fill="url(#trail-fade)"/></mask></defs><g mask="url(#trail-mask)"><g id="trail7"><rect x="0" width="270" height="150" fill="url(#paw-trail)"/></g></g><ellipse cx="250" cy="116" rx="63" ry="5" fill="#754e4333"/><g id="far-legs7"></g><g id="fox-body7"><g id="fox-tail7"><path d="M214 65L188 55 156 66 128 92 152 100 180 91 203 85Z" fill="#b84b27"/><path d="M214 65L188 55 170 76 203 85Z" fill="#e87e36"/><path d="M170 76L156 66 128 92 152 100Z" fill="#ffebbc"/><path d="M128 92L170 76 152 100Z" fill="#d5d5c0"/></g><path d="M205 63L227 54 273 56 296 69 281 91 238 88 213 83Z" fill="#cc602f"/><path d="M205 63L227 54 241 70 213 83Z" fill="#e99b50"/><path d="M227 54L273 56 257 75 241 70Z" fill="#f3ac61"/><path d="M241 70L257 75 238 88 213 83Z" fill="#ac472c"/><path d="M273 56L296 69 281 91 257 75Z" fill="#e47d39"/><path d="M257 75L281 91 238 88Z" fill="#f5d8ad"/><g id="fox-head7"><path d="M281 62L287 37 296 26 301 43 313 44 333 60 318 69 296 74Z" fill="#ea914a"/><path d="M287 37L296 26 301 43Z" fill="#733d30"/><path d="M300 45L306 29 314 47Z" fill="#cb6a31"/><path d="M306 29L309 42 314 47Z" fill="#382f2c"/><path d="M281 62L300 53 318 69 296 74Z" fill="#fff0ce"/><path d="M300 53L313 44 333 60 318 69Z" fill="#d16e34"/><path d="M309 61L333 60 318 69Z" fill="#f1dfb9"/><path d="M329 58L336 60 332 64 327 62Z" fill="#28393a"/><path d="M308 51L314 53 309 55Z" fill="#28393a"/></g></g><g id="near-legs7"></g><g id="goose7"><path d="M414 65L397 53 407 76 431 86 456 80 468 65 449 58Z" fill="#f8ebc9"/><path d="M407 76L431 86 444 69 414 65Z" fill="#c7cbb9"/><path d="M444 69L449 58 468 65 456 80Z" fill="#fff8df"/><path d="M457 71L468 54 478 35 489 26 498 28 501 34 491 40 482 56 472 78 456 80Z" fill="#fff7d9"/><path d="M457 71L478 35 482 56 472 78Z" fill="#dddac0"/><path d="M499 29L513 34 499 38 494 35Z" fill="#e5b14b"/><circle cx="492" cy="31" r="1.5" fill="#293a3d"/><path d="M431 84L418 91 409 89M444 84L431 93 423 93" stroke="#ca8d45" stroke-width="2" fill="none"/><g id="goose-wing7"></g></g></svg>';
    const svg = chaseHost.querySelector('svg');
    const farLegs = svg.querySelector('#far-legs7');
    const nearLegs = svg.querySelector('#near-legs7');
    const ns = 'http://www.w3.org/2000/svg';
    const legs = [];
    for (let i = 0; i < 4; i++) {
      const g = document.createElementNS(ns, 'g');
      g.innerHTML = '<path/><path/><path/>';
      (i < 2 ? farLegs : nearLegs).append(g);
      legs.push(g);
    }
    const point = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;
    const segment = (a, b, w1, w2) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      const nx = -dy / len;
      const ny = dx / len;
      return `M${point(a[0] + nx * w1, a[1] + ny * w1)}L${point(b[0] + nx * w2, b[1] + ny * w2)} ${point(b[0] - nx * w2, b[1] - ny * w2)} ${point(a[0] - nx * w1, a[1] - ny * w1)}Z`;
    };
    const hindPoses = [
      [0, -14, 24, -6, 12],
      [0.24, -25, 29, -15, 17],
      [0.48, 18, 14, 9, 7],
      [0.72, 11, 6, -4, 13],
      [1, -14, 24, -6, 12],
    ];
    const frontPoses = [
      [0, 23, 25, 9, 16],
      [0.24, 7, 30, 2, 17],
      [0.48, -22, 23, -7, 14],
      [0.72, -8, 8, -12, 9],
      [1, 23, 25, 9, 16],
    ];
    const foxBody = svg.querySelector('#fox-body7');
    const foxTail = svg.querySelector('#fox-tail7');
    const foxHead = svg.querySelector('#fox-head7');
    const goose = svg.querySelector('#goose7');
    const trail = svg.querySelector('#trail7');
    const gooseWing = svg.querySelector('#goose-wing7');
    gooseWing.innerHTML = '<path fill="#fff1ce"/><path fill="#e1d6b8"/><path fill="#c8c6b5"/>';
    const wing = gooseWing.children;

    function drawChase(t) {
      const phase = t / 590;
      const bob = 4 - 4 * Math.cos(phase * Math.PI * 2);
      foxBody.setAttribute('transform', `translate(0 ${bob})`);
      foxTail.setAttribute('transform', `rotate(${9 * Math.sin(phase * Math.PI * 2)} 210 70)`);
      foxHead.setAttribute('transform', `rotate(${-4 * Math.sin(phase * Math.PI * 2)} 287 64)`);
      legs.forEach((g, i) => {
        const hind = i % 2 === 0;
        const p = (phase + (hind ? 0.32 : 0) + (i < 2 ? 0.055 : 0)) % 1;
        const poses = hind ? hindPoses : frontPoses;
        let j = 0;
        while (j < poses.length - 2 && p > poses[j + 1][0]) j++;
        const A = poses[j];
        const B = poses[j + 1];
        const u = (p - A[0]) / (B[0] - A[0]);
        const v = u * u * (3 - 2 * u);
        const mix = (k) => A[k] + (B[k] - A[k]) * v;
        const hip = [hind ? 222 : 280, (hind ? 78 : 79) + bob];
        const joint = [hip[0] + mix(3), hip[1] + mix(4)];
        const foot = [hip[0] + mix(1), hip[1] + mix(2)];
        const paths = g.children;
        paths[0].setAttribute('d', segment(hip, joint, hind ? 10 : 8, 4.5));
        paths[0].setAttribute('fill', i < 2 ? '#9b4d2e' : '#d77c3a');
        paths[1].setAttribute('d', segment(joint, foot, 4, 3));
        paths[1].setAttribute('fill', i < 2 ? '#293638' : '#453b32');
        paths[2].setAttribute(
          'd',
          `M${foot[0] - 3} ${foot[1] - 3}L${foot[0] + 7} ${foot[1] - 2} ${foot[0] + 10} ${foot[1] + 2} ${foot[0] - 3} ${foot[1] + 2}Z`,
        );
        paths[2].setAttribute('fill', '#303637');
      });
      const flap = Math.sin(t / 210);
      const tipY = 58 - 42 * flap;
      const elbowY = 62 - 25 * flap;
      wing[0].setAttribute(
        'd',
        `M441 68L422 ${elbowY} 388 ${tipY} 402 ${tipY + 15} 411 ${elbowY + 13} 432 78Z`,
      );
      wing[1].setAttribute('d', `M441 68L422 ${elbowY} 411 ${elbowY + 13} 432 78Z`);
      wing[2].setAttribute('d', `M422 ${elbowY}L388 ${tipY} 402 ${tipY + 15}Z`);
      goose.setAttribute('transform', `translate(0 ${-32 + Math.sin(t / 430) * 4})`);
      trail.setAttribute('transform', `translate(${-((t / 8) % 65)} 0)`);
    }

    let chaseRaf = 0;
    function chaseLoop(t) {
      drawChase(t);
      chaseRaf = requestAnimationFrame(chaseLoop);
    }
    function syncChase() {
      cancelAnimationFrame(chaseRaf);
      if (document.hidden || document.body.classList.contains('subpage')) return;
      if (reduced.matches) drawChase(100);
      else chaseRaf = requestAnimationFrame(chaseLoop);
    }
    new MutationObserver(syncChase).observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
    document.addEventListener('visibilitychange', syncChase);
    reduced.addEventListener('change', syncChase);
    syncChase();
  }

  // 9. 主页植物与细雪装饰（保留四卡落雪、随笔桂花、唱片左侧藤蔓及其播放联动；已移除右侧长藤）
  document.querySelectorAll('#home .social').forEach((card) => {
    const snow = document.createElement('span');
    snow.className = 'powder';
    snow.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 6; i++) {
      const flake = document.createElement('i');
      flake.style.left = `${12 + (i + Math.random()) * 12}%`;
      flake.style.setProperty('--drift', `${Math.random() * 19 - 9}px`);
      flake.style.setProperty('--drop', `${22 + Math.random() * 19}px`);
      flake.style.animationDuration = `${4.3 + Math.random() * 2.4}s`;
      flake.style.animationDelay = `-${Math.random() * 4}s`;
      flake.addEventListener('animationiteration', () => {
        flake.style.setProperty('--drift', `${Math.random() * 19 - 9}px`);
        flake.style.setProperty('--drop', `${22 + Math.random() * 19}px`);
      });
      snow.append(flake);
    }
    card.append(snow);
  });

  function mountSprig(selector, className) {
    const target = $(selector);
    if (!target) return null;
    const el = document.createElement('span');
    el.className = `sprig ${className}`;
    el.setAttribute('aria-hidden', 'true');
    target.prepend(el);
    return el;
  }

  const bloom = mountSprig('#journal', 'bloom');
  const leftVine = mountSprig('.record-scene', 'vine');

  $('#journal')?.addEventListener('pointerenter', () => {
    if (!bloom || reduced.matches || bloom.childElementCount) return;
    for (let i = 0; i < 2; i++) {
      const petal = document.createElement('i');
      petal.style.cssText = `position:absolute;left:${20 + i * 20}%;top:24%;width:5px;height:3px;background:#ffde78;border-radius:60% 30%;opacity:0`;
      bloom.append(petal);
      petal.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.2 },
          { opacity: 0, transform: 'translate(-24px,50px) rotate(235deg)' },
        ],
        { duration: 1700, delay: 450 * i },
      ).onfinish = () => petal.remove();
    }
  });

  audio.addEventListener('loadeddata', () => {
    if (leftVine && !reduced.matches) {
      leftVine.animate(
        [
          { scale: '.93', rotate: '6deg' },
          { scale: '1', rotate: '0deg' },
        ],
        { duration: 800, easing: 'ease-out' },
      );
    }
  });

  // 10. 统一入口圆头 SVG 箭头替换
  function upgradeEntryMarks(root) {
    for (const el of root.querySelectorAll(
      'a, .arrow, .round-link, .empty-label, label, a span, a b, #viewArt span, .folio .cta',
    )) {
      const text = el.lastChild;
      if (!text || text.nodeType !== 3 || !text.data.trimEnd().endsWith('↗')) continue;
      text.data = text.data.trimEnd().slice(0, -1);
      el.classList.add('entry-mark');
    }
  }
  upgradeEntryMarks(document);
  new MutationObserver((records) => {
    for (const change of records) {
      for (const node of change.addedNodes) {
        if (node.nodeType === 1 && node.childElementCount) upgradeEntryMarks(node);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
