const sharp = require('sharp');
const path = require('node:path');
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
function random(x, y) {
  let t = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967295;
}
function n(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * (3 - 2 * f),
    v = g * g * (3 - 2 * g);
  return mix(
    mix(random(i, j), random(i + 1, j), u),
    mix(random(i, j + 1), random(i + 1, j + 1), u),
    v,
  );
}
(async () => {
  const { data, info } = await sharp('public/images/portfolio-land.png')
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width,
    h = info.height;
  function sample(u, v) {
    const x = (u * w + w) % w,
      y = Math.max(0, Math.min(h - 1.01, v * (h - 1))),
      a = Math.floor(x),
      b = Math.floor(y);
    return (
      mix(
        mix(data[b * w + a], data[b * w + ((a + 1) % w)], x - a),
        mix(data[(b + 1) * w + a], data[(b + 1) * w + ((a + 1) % w)], x - a),
        y - b,
      ) / 255
    );
  }
  const N = 1080,
    R = 517,
    arr = Buffer.alloc(N * N * 4),
    rad = Math.PI / 180,
    tilt = -12 * rad,
    a = 130 * rad,
    b = 15 * rad;
  const C = Math.cos(tilt),
    S = Math.sin(tilt),
    cb = Math.cos(b),
    sb = Math.sin(b);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (x - (N - 1) / 2) / R,
        dy = ((N - 1) / 2 - y) / R,
        r2 = dx * dx + dy * dy;
      if (r2 > (1 + 1 / R) ** 2) continue;
      const xx = dx * C - dy * S,
        yy = dx * S + dy * C,
        z = Math.sqrt(Math.max(0, 1 - r2));
      const lat = Math.asin(Math.max(-1, Math.min(1, yy * cb + z * sb))),
        lon = a + Math.atan2(xx, z * cb - yy * sb);
      const u = (lon / (2 * Math.PI) + 0.5 + 1) % 1,
        v = 0.5 - lat / Math.PI;
      const land = sample(u, v);
      const f = n(u * 92, v * 78),
        big = n(u * 16, v * 22),
        m = n(u * 360, v * 328),
        grain = random(x, y) - 0.5;
      const d = clamp(-0.42 * dx + 0.49 * dy + 0.72 * z),
        light = 0.49 + 0.51 * d;
      const shine = Math.pow(
        Math.max(0, -0.25 * dx + 0.29 * dy + 0.923 * z),
        10,
      );
      const grey = (r, g, b) => [r, g, b];
      const ocean = grey(21 + 8 * big, 30 + 12 * big, 31 + 13 * big);
      const soil = grey(
        117 + 32 * big + 25 * f + 6 * m,
        136 + 36 * big + 19 * f + 6 * m,
        126 + 32 * big + 20 * f + 6 * m,
      );
      const rim = Math.pow(1 - z, 7) * 12,
        grid =
          1 -
          Math.min(
            1,
            Math.min(
              Math.abs(((lat / rad + 367.5) % 15) - 7.5),
              Math.abs(((lon / rad + 1087.5) % 15) - 7.5),
            ) / 0.22,
          );
      const i = (y * N + x) * 4;
      for (let k = 0; k < 3; k++) {
        arr[i + k] = Math.max(
          0,
          Math.min(
            255,
            mix(ocean[k], soil[k], land) * light +
              shine * (8 + k * 2) +
              rim +
              grid * 5 +
              grain * 8,
          ),
        );
      }
      arr[i + 3] = Math.round(255 * clamp((1 - Math.sqrt(r2)) * R + 0.45));
    }
  await sharp(arr, { raw: { width: N, height: N, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 100 })
    .toFile(path.join('public', 'images', 'meridian-plate.webp'));
  console.log(
    'Rendered original orthographic globe from Natural Earth land mask',
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
