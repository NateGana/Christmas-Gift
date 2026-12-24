(() => {
  'use strict';

  const get = id => document.getElementById(id);
  const dialog = get('letter');
  const tree = document.querySelector('.tree');
  const motion = get('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;

  // The button and tree open the same keyboard-accessible letter.
  function showLetter() {
    if (dialog.open) return;
    dialog.showModal();
    dialog.querySelector('.paper').scrollTop = 0;
    updateMotion();
  }

  function closeLetter() {
    if (!dialog.open || dialog.classList.contains('closing')) return;
    dialog.classList.add('closing');
    setTimeout(() => {
      dialog.close();
      dialog.classList.remove('closing');
      updateMotion();
    }, reduced.matches ? 0 : 280);
  }
  get('open').addEventListener('click', showLetter);
  tree.addEventListener('click', showLetter);
  get('close').addEventListener('click', closeLetter);
  dialog.addEventListener('click', e => {
    if (e.target === dialog) closeLetter();
  });
  dialog.addEventListener('cancel', e => {
    e.preventDefault();
    closeLetter();
  });

  // Tap the instant print to inspect the original, then return to the note.
  const photo = get('photo');
  get('gift').addEventListener('click', () => {
    photo.querySelector('img').src = get('snapshot').src;
    photo.showModal();
  });
  photo.addEventListener('click', () => photo.close());

  // Shared, pre-rendered pools of light keep the animation lightweight.
  function sprite(colors) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const c = tile.getContext('2d');
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    colors.forEach(([at, color]) => g.addColorStop(at, color));
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
    return tile;
  }
  const glow = sprite([[0,'#fff'],[.06,'#fff9cd'],[.17,'#ffcc65ae'],[.4,'#ff9c3750'],[1,'#ff7f0000']]);
  const blur = sprite([[0,'#ffcd8e'],[.33,'#ffbd7690'],[1,'#ffb55700']]);
  const flake = sprite([[0,'#fff5eb'],[.36,'#fff6e5'],[1,'#ffe6d000']]);
  const snow = get('snow');
  const light = get('light');
  const sky = snow.getContext('2d');
  const shine = light.getContext('2d');
  const rand = Math.random;
  const tau = 2 * Math.PI;
  const mod = (v, range) => ((v % range) + range) % range;
  let w, h, flakes, elapsed = 0, last = 0, frame;

  function resize() {
    const density = Math.min(2, window.devicePixelRatio || 1);
    w = snow.clientWidth;
    h = snow.clientHeight;
    snow.width = w * density;
    snow.height = h * density;
    sky.setTransform(density, 0, 0, density, 0, 0);
    light.width = light.clientWidth * density;
    light.height = light.clientHeight * density;
    // Tree coordinates are independent of actual image and viewport resolution.
    shine.setTransform(light.width / 616, 0, 0, light.height / 660, light.width / 7, light.height / 12);
    flakes = Array.from({ length: Math.min(270, Math.round(w * h / 7200) + 36) }, (_, i) => {
      const z = rand();
      const soft = i % 7 === 0;
      return {
        x: rand() * w, y: rand() * h, phase: tau * rand(), speed: 7 + 23 * z,
        size: soft ? 10 + 33 * z : 1.5 + z * z * 4.4,
        alpha: soft ? .07 + z * .18 : .18 + rand() * .68,
        img: soft ? blur : flake
      };
    });
    paint(elapsed);
  }

  function dot(c, img, x, y, size, alpha) {
    c.globalAlpha = Math.min(1, Math.max(0, alpha));
    c.drawImage(img, x - size / 2, y - size / 2, size, size);
  }

  // Sample cubic curves tracing the two visible gold ribbons on the artwork.
  function trail(coords) {
    const result = [];
    for (let i = 0; i < coords.length - 2; i += 6) {
      for (let j = 0; j < 90; j++) {
        const u = j / 90, v = 1 - u;
        const at = s => v*v*v * coords[s] + 3*v*v*u * coords[s+2]
          + 3*v*u*u * coords[s+4] + u*u*u * coords[s+6];
        result.push([at(i), at(i + 1)]);
      }
    }
    return result;
  }
  const trails = [
    trail([14,437, 3,406,37,374,105,353, 194,325,342,313,372,285, 391,265,352,263,328,263]),
    trail([114,255, 54,239,93,209,169,182, 222,165,294,151,306,125, 313,111,291,104,273,104])
  ];
  const dust = Array.from({length: 185}, (_, i) => ({
    path: trails[i % 2], t: rand(), phase: rand() * tau, spread: 4 + rand() ** 2 * 23, size: 2 + rand() * 9
  }));
  const bulbs = [
    [205,79],[240,96],[173,123],[249,142],[211,161],[278,192],
    [135,225],[271,235],[154,260],[217,281],[305,300],[100,313],
    [175,337],[232,354],[353,347],[284,376],[145,395],[64,407],
    [93,434],[193,448],[236,418],[326,429],[384,402],[267,474]
  ];
  function paint(t) {
    sky.clearRect(0, 0, w, h);
    for (const f of flakes) {
      const x = f.x + Math.sin(t * .41 + f.phase) * 16;
      const y = mod(f.y + t * f.speed, h + 50) - 25;
      const opacity = f.alpha * (.74 + .26 * Math.sin(t * 1.32 + f.phase));
      dot(sky, f.img, x, y, f.size, opacity);
    }

    shine.clearRect(-88,-55,616,660);
    const pulse = Math.sin(t * 2.1);
    dot(shine, glow, 220, 39, 151 + pulse * 15, .73 + .18 * pulse);
    bulbs.forEach(([x, y], i) => {
      const a = (.5 + .5 * Math.cos(i * 13.63 + t * (1.45 + i % 5 * .32))) ** 3;
      dot(shine, glow, x, y, 18 + 32 * a, .08 + .92 * a);
    });
    for (const d of dust) {
      const u = (d.t + t * .064) % 1;
      const [x, y] = d.path[Math.floor(u * d.path.length)];
      const jitter = d.phase + t * .82;
      dot(shine, glow, x + Math.cos(jitter) * d.spread, y + Math.sin(jitter) * d.spread,
        d.size, (.5 + .46 * Math.sin(jitter * 3.4)) * Math.sin(u * Math.PI));
    }
    trails.forEach((path, i) => {
      const progress = (t * .15 + i * .5) % 1;
      for (let n = 0; n < 24; n++) {
        const u = progress - n * .004;
        if (u < 0) break;
        const [x, y] = path[Math.floor(u * path.length)];
        dot(shine, glow, x, y, n === 0 ? 56 : 14, (1 - n / 24) * Math.sin(Math.PI * u));
      }
    });
  }

  function tick(now) {
    if (!last || now - last >= 1000 / 30 - 1) {
      if (last) elapsed += Math.min(.1, (now - last) / 1000);
      paint(elapsed);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    last = 0;
    document.body.classList.toggle('paused', paused || dialog.open);
    motion.setAttribute('aria-label', paused ? 'Resume snowfall' : 'Pause snowfall');
    if (!paused && !dialog.open && !document.hidden) frame = requestAnimationFrame(tick);
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    updateMotion();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    updateMotion();
  });
  document.addEventListener('visibilitychange', updateMotion);
  const observer = new ResizeObserver(resize);
  observer.observe(snow);
  observer.observe(light);
  resize();
  updateMotion();
})();
