// Project the route network with the same longitude and latitude as
// the texture in voyage.frag. Each point is a unit vector on Earth.
const rad = Math.PI / 180;
const cities: [number, number, string?][] = [
  [106.85, -6.1],
  [113.5, 22.3],
  [103.8, 1.3, 'SINGAPORE'],
  [139.7, 35.6, 'TOKYO'],
  [72.8, 18.9],
  [151.2, -33.8, 'SYDNEY'],
  [55.3, 25.2, 'DUBAI'],
  [121.5, 31.2, 'SHANGHAI'],
  [18.4, -33.9],
  [32.55, 30],
  [120.98, 14.6],
  [80.2, 13.1],
  [135.37, 34.68],
  [4.48, 51.92, 'ROTTERDAM'],
  [-74, 40.7, 'NEW YORK'],
  [-118.25, 33.74, 'LOS ANGELES'],
  [-46.33, -23.95, 'SANTOS'],
  [-79.55, 8.97],
  [-71.63, -33.04],
  [174.77, -36.85],
];
const links = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [0, 5],
  [0, 6],
  [0, 7],
  [0, 8],
  [0, 9],
  [0, 10],
  [0, 11],
  [0, 12],
  [9, 13],
  [13, 14],
  [14, 17],
  [15, 17],
  [17, 18],
  [16, 14],
  [8, 16],
  [3, 15],
  [5, 19],
  [19, 18],
  [7, 15],
];

export function worldNetwork(svg: SVGSVGElement) {
  const shapes = cities.map(([lon, lat, name]) => {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const dot = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'circle',
    );
    dot.setAttribute('r', name ? '.75' : '.55');
    if (name || lon === 106.85) {
      const halo = dot.cloneNode() as SVGCircleElement;
      halo.setAttribute('r', '1.85');
      halo.setAttribute('fill', '#ffc14b');
      halo.setAttribute('opacity', '.32');
      group.append(halo);
    }
    group.append(dot);
    let caption: SVGTextElement | undefined;
    if (name) {
      const label = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'text',
      );
      label.setAttribute('x', '1.7');
      label.setAttribute('y', '-1.3');
      label.textContent = name;
      group.append(label);
      caption = label;
    }
    svg.append(group);
    return {
      group,
      caption,
      lon: lon * rad,
      cos: Math.cos(lat * rad),
      sin: Math.sin(lat * rad),
      x: 0,
      y: 0,
      z: 0,
    };
  });
  const path = svg.querySelector('path')!;
  // Interpolate on the great circle, clipping each line at the limb.
  return (longitude: number) => {
    for (const p of shapes) {
      const d = p.lon - longitude;
      const front = p.cos * Math.cos(d);
      p.x = p.cos * Math.sin(d);
      p.y = -(0.9943 * p.sin + 0.1063 * front);
      p.z = 0.9943 * front - 0.1063 * p.sin;
      p.group.style.opacity = String(Math.min(1, Math.max(0, p.z * 6)));
      if (p.caption && p.z > 0) {
        const inward = p.x > 0.65;
        p.caption.setAttribute('text-anchor', inward ? 'end' : 'start');
        p.caption.setAttribute('x', inward ? '-1.7' : '1.7');
        p.caption.style.opacity = String(
          Math.max(0, Math.min(1, (p.z - 0.22) * 5)),
        );
      }
      if (p.z > 0)
        p.group.setAttribute(
          'transform',
          `translate(${100 * p.x} ${100 * p.y})`,
        );
    }
    let lines = '';
    for (const [i, j] of links) {
      const a = shapes[i],
        b = shapes[j];
      if (a.z <= 0 && b.z <= 0) continue;
      const start = a.z < 0 ? a.z / (a.z - b.z) : 0;
      const end = b.z < 0 ? a.z / (a.z - b.z) : 1;
      for (let k = 0; k <= 20; k++) {
        const t = start + ((end - start) * k) / 20;
        const x = a.x + (b.x - a.x) * t,
          y = a.y + (b.y - a.y) * t,
          z = a.z + (b.z - a.z) * t;
        const scale = 100 / Math.sqrt(x * x + y * y + z * z);
        lines +=
          (k ? 'L' : 'M') +
          (x * scale).toFixed(2) +
          ' ' +
          (y * scale).toFixed(2);
      }
    }
    path.setAttribute('d', lines);
    return shapes[0];
  };
}
