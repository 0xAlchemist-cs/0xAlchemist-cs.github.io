export async function globe(
  canvas: HTMLCanvasElement,
  toggle: HTMLButtonElement,
  dialog: HTMLDialogElement,
) {
  const img = new Image();
  img.src = '/images/atlas-height.png';
  await img.decode();
  const mask = document.createElement('canvas');
  mask.width = img.width;
  mask.height = img.height;
  const m = mask.getContext('2d')!;
  m.drawImage(img, 0, 0);
  const pixels = m.getImageData(0, 0, img.width, img.height).data;
  const ctx = canvas.getContext('2d')!;
  const { sin, cos, PI } = Math;
  const rad = PI / 180;
  const radius = 252;
  // Natural Earth coastlines + Mapzen z2 elevations. See /images/atlas-height.txt.
  // Equal-area particle spacing, with exaggerated height and brighter particles on ridges.
  const levels = [
    '#4388fa',
    '#3eb7ff',
    '#31d8f3',
    '#59f6e4',
    '#a4fff9',
    '#f0fcff',
  ];
  const groups: number[][] = levels.map(() => []);
  const rows = 228;
  for (let j = 0; j < rows; j++) {
    const lat = 90 - ((j + 0.5) * 180) / rows;
    const count = Math.round(2 * rows * cos(lat * rad));
    for (let i = 0; i < count; i++) {
      const u = (i + (j % 2) * 0.5) / count;
      const col = Math.floor(u * img.width);
      const row = Math.floor(((j + 0.5) * img.height) / rows);
      const value = pixels[4 * (row * img.width + col)];
      if (!value) continue;
      const elevation = (value - 1) * 25;
      const level = [150, 600, 1300, 2500, 4200].filter(
        (threshold) => elevation >= threshold,
      ).length;
      const r = radius + Math.min(14, elevation * 0.0024);
      const [x, y, z] = at(360 * u - 180, lat);
      groups[level].push(r * x, r * y, r * z, 1 - radius / r);
    }
  }
  const terrain = groups.map((group) => new Float32Array(group));
  let yaw = 118 * rad,
    pitch = 16 * rad,
    last = 0,
    frame = 0,
    visible = false,
    drag: PointerEvent | null = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches;

  function at(lon: number, lat: number) {
    return [
      sin(lon * rad) * cos(lat * rad),
      sin(lat * rad),
      cos(lon * rad) * cos(lat * rad),
    ];
  }
  const grid: number[][][] = [];
  for (let lon = -180; lon < 180; lon += 20)
    grid.push(Array.from({ length: 91 }, (_, i) => at(lon, i * 2 - 90)));
  for (let lat = -80; lat <= 80; lat += 20)
    grid.push(Array.from({ length: 181 }, (_, i) => at(i * 2, lat)));
  // Schematic corridors via maritime waypoints, not vessel tracks.
  const lanes = [
    {
      zh: '东亚—澳洲',
      en: 'East Asia – Australia',
      view: [118, 16],
      via: [
        [121, 31],
        [124, 28],
        [129, 24],
        [137, 15],
        [145, 8],
        [154, 1],
        [157, -10],
        [157, -22],
        [151, -34],
      ],
    },
    {
      zh: '跨太平洋',
      en: 'Transpacific',
      view: [180, 29],
      via: [
        [140, 35],
        [144, 34],
        [160, 42],
        [180, 47],
        [-157, 46],
        [-134, 40],
        [-118, 34],
      ],
    },
    {
      zh: '巴拿马运河',
      en: 'Panama Canal',
      view: [-102, 14],
      via: [
        [-118, 34],
        [-120, 30],
        [-112, 21],
        [-95, 11],
        [-80, 6],
        [-79.5, 9],
        [-80, 9.4],
        [-81, 17],
        [-85, 21],
        [-85, 23],
        [-80, 24],
        [-75, 34],
        [-74, 40],
      ],
    },
    {
      zh: '北大西洋',
      en: 'North Atlantic',
      view: [-37, 43],
      via: [
        [-74, 40],
        [-68, 41],
        [-50, 44],
        [-30, 48],
        [-10, 49],
        [-3, 49.5],
        [1.5, 51],
        [4, 52],
      ],
    },
    {
      zh: '苏伊士运河',
      en: 'Suez Canal',
      view: [45, 26],
      via: [
        [104, 1],
        [103, 1.3],
        [100, 4],
        [96, 6],
        [80, 5],
        [74, 7],
        [52, 13],
        [44, 12.5],
        [40, 19],
        [34, 27],
        [32.5, 30],
        [32.3, 31.6],
        [26, 33],
        [16, 35],
        [11, 37],
        [2, 37],
        [-6, 36],
        [-10, 37],
        [-11, 44],
        [-6, 49],
        [1.5, 51],
        [4, 52],
      ],
    },
    {
      zh: '好望角',
      en: 'Cape of Good Hope',
      view: [19, -14],
      via: [
        [-6, 36],
        [-12, 33],
        [-20, 19],
        [-19, 5],
        [-2, -17],
        [11, -31],
        [18, -36],
        [26, -36],
        [45, -29],
        [72, -13],
        [88, -6],
        [96, 5],
      ],
    },
    {
      zh: '霍尔木兹海峡',
      en: 'Strait of Hormuz',
      view: [65, 17],
      via: [
        [55, 25],
        [56.5, 26.5],
        [58, 25],
        [62, 22],
        [68, 19],
        [72.7, 19],
      ],
    },
    {
      zh: '马六甲海峡',
      en: 'Malacca Strait',
      view: [103, 10],
      via: [
        [80, 5],
        [96, 6],
        [100, 4],
        [103, 1.3],
        [104, 1],
        [106, 3],
        [109, 8],
        [113, 12],
        [115, 17],
        [114, 22],
      ],
    },
    {
      zh: '南大西洋',
      en: 'South Atlantic',
      view: [-28, -5],
      via: [
        [-46, -24],
        [-34, -18],
        [-28, -6],
        [-23, 9],
        [-20, 19],
        [-12, 33],
        [-6, 36],
      ],
    },
  ];
  const routes = lanes.map(({ via }) => {
    const path = [at(via[0][0], via[0][1])];
    for (const [lon, lat] of via.slice(1)) {
      const start = path[path.length - 1],
        end = at(lon, lat);
      const steps = Math.ceil(
        110 * Math.hypot(...start.map((x, j) => end[j] - x)),
      );
      for (let i = 1; i <= steps; i++) {
        const v = start.map((x, j) => x + ((end[j] - x) * i) / steps);
        const len = Math.hypot(...v);
        path.push(v.map((x) => x / len));
      }
    }
    return path;
  });
  const picker = document.querySelector<HTMLSelectElement>('#shipping-lane')!;
  lanes.forEach((lane) =>
    picker.add(
      new Option(document.documentElement.lang === 'en' ? lane.en : lane.zh),
    ),
  );
  let selected = 0,
    velocity = 0;
  let target: { yaw: number; pitch: number } | null = null;
  picker.onchange = () => {
    selected = picker.selectedIndex;
    const [lon, lat] = lanes[selected].view;
    const angle = lon * rad - yaw;
    if (paused || reduced.matches) {
      yaw = lon * rad;
      pitch = lat * rad;
    } else {
      target = {
        yaw: yaw + Math.atan2(sin(angle), cos(angle)),
        pitch: lat * rad,
      };
    }
    velocity = elapsed = 0;
    sync();
  };
  function draw() {
    const c = cos(yaw),
      s = sin(yaw),
      p = cos(pitch),
      q = sin(pitch);
    ctx.clearRect(-300, -300, 600, 600);
    function line(vertices: number[][]) {
      let drawing = false;
      for (const [x, y, z] of vertices) {
        const depth = x * s + z * c;
        const u = radius * (x * c - z * s),
          v = radius * (depth * q - y * p);
        if (depth * p + y * q < 0) {
          drawing = false;
          continue;
        }
        if (drawing) ctx.lineTo(u, v);
        else ctx.moveTo(u, v);
        drawing = true;
      }
    }
    ctx.beginPath();
    for (const row of grid) line(row);
    ctx.strokeStyle = 'rgba(105,177,255,.19)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    terrain.forEach((dots, level) => {
      ctx.beginPath();
      for (let i = 0; i < dots.length; i += 4) {
        const x = dots[i],
          y = dots[i + 1],
          z = dots[i + 2];
        const depth = x * s + z * c;
        const front = (depth * p + y * q) / radius;
        if (front <= 0) continue;
        // Ease exaggerated relief back to the sphere at the horizon.
        const scale = 1 - dots[i + 3] * Math.max(0, 1 - front * 4);
        const u = (x * c - z * s) * scale,
          v = (depth * q - y * p) * scale;
        const size = (0.46 + 0.72 * front) * (1 + level * 0.058);
        ctx.moveTo(u + size, v);
        ctx.arc(u, v, size, 0, 2 * PI);
      }
      ctx.fillStyle = levels[level];
      ctx.fill();
    });
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([5, 6]);
    ctx.lineDashOffset = -(elapsed * 0.009) % 11;
    for (const active of [false, true]) {
      ctx.beginPath();
      routes.forEach((path, index) => {
        if ((index === selected) === active) line(path);
      });
      ctx.lineWidth = active ? 5 : 3.7;
      ctx.strokeStyle = active ? '#2584ff55' : '#116cfa33';
      ctx.stroke();
      ctx.lineWidth = active ? 2.8 : 2;
      ctx.strokeStyle = active ? '#83d3ff' : '#459aff';
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 2.2;
    for (const [x, y, z] of ports) {
      const depth = x * s + z * c;
      if (depth * p + y * q <= 0) continue;
      const u = radius * (x * c - z * s),
        v = radius * (depth * q - y * p);
      ctx.beginPath();
      ctx.arc(u, v, 8 + 1.8 * sin(elapsed * 0.003), 0, 2 * PI);
      ctx.fillStyle = '#2487ff44';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(u, v, 4, 0, 2 * PI);
      ctx.fillStyle = '#269aff';
      ctx.fill();
      ctx.strokeStyle = '#d0fcff';
      ctx.stroke();
    }
  }
  let elapsed = 0;
  const ports = routes.flatMap((path) => [path[0], path[path.length - 1]]);

  function tick(t: number) {
    frame = 0;
    const rotating =
      visible && !document.hidden && !paused && !drag && !dialog.open;
    if (rotating && last) {
      const dt = Math.min(t - last, 50);
      elapsed += dt;
      if (target) {
        const t = 1 - Math.exp(-dt / 135);
        yaw += (target.yaw - yaw) * t;
        pitch += (target.pitch - pitch) * t;
        if (Math.abs(target.yaw - yaw) + Math.abs(target.pitch - pitch) < 0.001)
          target = null;
      } else {
        yaw += dt * (0.000061 + velocity);
        velocity *= Math.exp(-dt / 185);
      }
    }
    last = rotating ? t : 0;
    draw();
    if (rotating) frame = requestAnimationFrame(tick);
  }
  function sync() {
    last = 0;
    toggle.textContent = paused ? '▶' : 'Ⅱ';
    toggle.setAttribute(
      'aria-label',
      (paused ? toggle.dataset.play : toggle.dataset.pause)!,
    );
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    canvas.width = canvas.height = Math.min(
      720,
      Math.round(canvas.clientWidth * Math.max(1.15, devicePixelRatio)),
    );
    const size = canvas.width;
    ctx.setTransform(size / 600, 0, 0, size / 600, size / 2, size / 2);
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ['open'],
  });
  reduced.onchange = () => {
    target = null;
    paused = reduced.matches;
    sync();
  };
  toggle.onclick = () => {
    velocity = 0;
    target = null;
    paused = !paused;
    sync();
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    velocity = 0;
    target = null;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    sync();
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    const delta = ((drag.clientX - e.clientX) * 3) / canvas.clientWidth;
    velocity = Math.max(
      -0.002,
      Math.min(0.002, delta / Math.max(8, e.timeStamp - drag.timeStamp)),
    );
    yaw += delta;
    pitch = Math.max(
      -1.3,
      Math.min(
        1.3,
        pitch + ((e.clientY - drag.clientY) * 3) / canvas.clientWidth,
      ),
    );
    drag = e;
    if (!frame) frame = requestAnimationFrame(tick);
  };
  canvas.onlostpointercapture = (e) => {
    if (!drag || e.timeStamp - drag.timeStamp > 80 || reduced.matches)
      velocity = 0;
    drag = null;
    sync();
  };
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
      return;
    target = null;
    velocity = 0;
    e.preventDefault();
    yaw += e.key === 'ArrowLeft' ? -0.16 : e.key === 'ArrowRight' ? 0.16 : 0;
    pitch = Math.max(
      -1.3,
      Math.min(
        1.3,
        pitch +
          (e.key === 'ArrowUp' ? 0.12 : e.key === 'ArrowDown' ? -0.12 : 0),
      ),
    );
    if (!frame) frame = requestAnimationFrame(tick);
  };
  sync();
}
