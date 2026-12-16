// Land silhouette derived from Natural Earth 1:50m land (public domain).
export async function globe(
  canvas: HTMLCanvasElement,
  toggle: HTMLButtonElement,
  dialog: HTMLDialogElement | null,
  {
    color = [22, 76, 255],
    autoplay = true,
    onReady,
  }: {
    color?: readonly [number, number, number];
    autoplay?: boolean;
    onReady?: () => void;
  } = {},
) {
  const img = new Image();
  img.src = '/images/portfolio-land.png';
  await img.decode();
  const mask = document.createElement('canvas');
  mask.width = img.width;
  mask.height = img.height;
  const m = mask.getContext('2d')!;
  m.drawImage(img, 0, 0);
  const pixels = m.getImageData(0, 0, img.width, img.height).data;
  const ctx = canvas.getContext('2d')!;
  const { sin, cos, PI } = Math;
  const points: number[] = [];
  // Equal-area sampling with slight jitter, fixed for the lifetime of the page.
  for (let i = 0; i < 93000; i++) {
    const lat = Math.asin((i + 0.5) / 46500 - 1),
      lon = (((i * 0.61803398875) % 1) - 0.5) * 2 * PI;
    const u = Math.floor((lon / (2 * PI) + 0.5) * img.width),
      v = Math.floor((0.5 - lat / PI) * img.height);
    if (pixels[4 * (u + v * img.width)] < 128) continue;
    const a = lon + (Math.random() - 0.5) * 0.009,
      b = lat + (Math.random() - 0.5) * 0.008;
    points.push(
      sin(a) * cos(b),
      sin(b),
      cos(a) * cos(b),
      0.65 + Math.random() * 1.65,
    );
  }
  const dots = new Float32Array(points);
  let yaw = 2.12,
    pitch = 0.31,
    last = 0,
    frame = 0,
    visible = false,
    drag: PointerEvent | null = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches || !autoplay;
  let buffer: ImageData;
  function draw() {
    if (!buffer) return;
    const { width, data } = buffer;
    const scale = width / 650;
    for (let i = 3; i < data.length; i += 4) data[i] = 0;
    const c = cos(yaw),
      s = sin(yaw),
      p = cos(pitch),
      q = sin(pitch);
    for (let i = 0; i < dots.length; i += 4) {
      const x = dots[i],
        y = dots[i + 1],
        z = dots[i + 2],
        depth = x * s + z * c;
      const front = depth * p + y * q;
      if (front < -0.75) continue;
      const size = dots[i + 3] * (front < 0 ? 0.52 : 0.65 + 0.55 * front);
      // Blend fractional pixel coverage so slow movement doesn't snap to a grid.
      const alpha = front < 0 ? 0.085 : 0.18 + 0.73 * front;
      const left = (325 + 290 * (x * c - z * s)) * scale,
        top = (325 - 290 * (y * p - depth * q)) * scale;
      const right = left + size * scale,
        bottom = top + size * scale;
      for (let row = Math.floor(top); row < bottom; row++) {
        const weight = alpha * (Math.min(row + 1, bottom) - Math.max(row, top));
        for (let col = Math.floor(left); col < right; col++) {
          const j = (row * width + col) * 4 + 3;
          data[j] +=
            (255 - data[j]) *
            weight *
            (Math.min(col + 1, right) - Math.max(col, left));
        }
      }
    }
    ctx.putImageData(buffer, 0, 0);
    if (onReady) {
      onReady();
      onReady = undefined;
    }
  }
  function tick(t: number) {
    frame = 0;
    const rotating =
      visible && !document.hidden && !paused && !drag && !dialog?.open;
    if (rotating && last) yaw += Math.min(t - last, 50) * 0.000046;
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
      1080,
      Math.round(canvas.clientWidth * devicePixelRatio),
    );
    buffer = ctx.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < buffer.data.length; i += 4) {
      buffer.data[i] = color[0];
      buffer.data[i + 1] = color[1];
      buffer.data[i + 2] = color[2];
    }
    sync();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  if (dialog)
    new MutationObserver(sync).observe(dialog, {
      attributes: true,
      attributeFilter: ['open'],
    });
  reduced.onchange = () => {
    paused = reduced.matches || !autoplay;
    sync();
  };
  toggle.onclick = () => {
    paused = !paused;
    sync();
  };
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
    sync();
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;
    yaw -= ((e.clientX - drag.clientX) * 3) / canvas.clientWidth;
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
  canvas.onlostpointercapture = () => {
    drag = null;
    sync();
  };
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
      return;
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
