// Local coordinates are pixels on the deck plan. +Y points aft; Z is height
// above the waterline. One static buffer serves every angle of the voyage.
type Point = [number, number, number];
export const stride = 9;
export function freighter(coarse = false) {
  const data: number[] = [];
  for (const [x, y] of [
    [-1, -1],
    [3, -1],
    [-1, 3],
  ])
    data.push(x, y, 0, 0, 0, 0, -1, 0, 0);
  // Materials: deck photograph, steel, boot stripe, bridge, glass, iron,
  // safety orange, lamps, and (8+) the sixteen corrugated container finishes.
  function face(
    a: Point,
    b: Point,
    c: Point,
    d: Point,
    n: Point,
    material: number,
    farNormal = n,
  ) {
    data.push(
      ...a,
      ...n,
      material,
      0,
      0,
      ...b,
      ...farNormal,
      material,
      1,
      0,
      ...c,
      ...farNormal,
      material,
      1,
      1,
      ...a,
      ...n,
      material,
      0,
      0,
      ...c,
      ...farNormal,
      material,
      1,
      1,
      ...d,
      ...n,
      material,
      0,
      1,
    );
  }
  function block(
    x: number,
    y: number,
    z: number,
    width: number,
    length: number,
    h: number,
    m: number,
    roof = m,
  ) {
    // Subpixel railings and fittings are invisible at software resolution.
    if (
      coarse &&
      Math.max(width, length, h) < 12 &&
      Math.min(width, length, h) < 2
    )
      return;
    const l = x - width / 2,
      r = x + width / 2,
      f = y - length / 2,
      b = y + length / 2,
      t = z + h;
    for (const sign of [-1, 1]) {
      const u = sign < 0 ? l : r,
        v = sign < 0 ? f : b;
      face([u, f, t], [u, b, t], [u, b, z], [u, f, z], [sign, 0, 0], m);
      face([l, v, t], [r, v, t], [r, v, z], [l, v, z], [0, sign, 0], m);
    }
    face([l, f, t], [r, f, t], [r, b, t], [l, b, t], [0, 0, 1], roof);
  }

  const sections = [
    [38, 0.4],
    [44, 10],
    [58, 23],
    [80, 39],
    [112, 54],
    [150, 62],
    [210, 66],
    [780, 66],
    [849, 65],
    [871, 60],
    [874, 0.1],
  ];
  for (let i = 1; i < sections.length; i++) {
    const [y, w] = sections[i - 1],
      [v, u] = sections[i];
    const high = 34 + Math.max(0, 138 - y) * 0.085,
      low = 34 + Math.max(0, 138 - v) * 0.085;
    face([-w, y, high], [w, y, high], [u, v, low], [-u, v, low], [0, 0, 1], 0);
    for (const sign of [-1, 1]) {
      // Match the tangent on either side of each station, but keep the
      // transom edge hard. Forward sections flare out above the waterline.
      const normal = (j: number): Point => {
        if (v === 874) return [0, 1, 0];
        const [a, wa] = sections[Math.max(0, j - 1)];
        const [b, wb] = sections[Math.min(sections.length - 2, j + 1)];
        const theta = Math.atan2(wb - wa, b - a);
        return [
          sign * Math.cos(theta),
          -Math.sin(theta),
          -0.095 - 0.14 * Math.max(0, 1 - a / 145),
        ];
      };
      const side = (height: number, start: number, width: number): Point => [
        sign * width * (0.94 + 0.06 * height),
        start + (1 - height) * Math.max(0, 140 - start) * 0.11,
        (34 + Math.max(0, 138 - start) * 0.085) * height,
      ];
      for (const [a, b, m] of [
        [0, 0.16, 2],
        [0.16, 0.975, 1],
        [0.975, 1, 5],
        [1, 1.024, 3],
      ]) {
        face(
          side(b, y, w),
          side(b, v, u),
          side(a, v, u),
          side(a, y, w),
          normal(i - 1),
          m,
          normal(i),
        );
      }
    }
  }

  // Fixed bay manifest, including a forward bridge and a separate aft funnel.
  const bays = [
    [118, 155, 192, 229, 266, 303],
    [348, 382, 418, 454, 492, 529, 567, 603, 641, 679, 715, 752],
    [814, 841, 869],
  ];
  for (const row of bays) {
    for (let b = 1; b < row.length; b++) {
      const front = row[b - 1],
        len = row[b] - front;
      const columns = front < 150 ? 11 : 13;
      for (let c = 0; c < columns; c++) {
        const x = (c - (columns - 1) / 2) * 9.55;
        const seed = front * 73 + c * 157;
        const layers =
          front > 800
            ? 3
            : front < 150
              ? 4
              : 6 +
                Math.round(Math.sin(front) * 1.25) -
                Number(c === 0 || c === columns - 1);
        for (let j = 0; j < layers; j++) {
          const finish =
            (seed +
              j * 7 +
              j * j * 3 +
              Math.floor(Math.sin(j * seed) * 39) +
              64) %
            16;
          block(
            x,
            front + len / 2,
            35 + j * 9.2,
            9.45,
            len - 1.3,
            9.15,
            8 + finish + (j === layers - 1 ? 16 : 0),
            0,
          );
        }
      }
      for (const sign of [-1, 1]) {
        block(62 * sign, front, 34, 2, 1.2, 24, 5);
        block(62 * sign, front, 58, 3, 1.5, 1, 3);
      }
    }
  }
  block(0, 324, 34, 99, 34, 78, 3);
  for (let i = 0; i < 7; i++) {
    const z = 47 + i * 9;
    block(0, 324, z, 102, 35, 1, 3);
    for (let j = -6; j <= 6; j++) block(j * 7, 306.8, z + 3, 2.3, 0.6, 2.5, 4);
    for (const sign of [-1, 1]) {
      block(sign * 50, 322, z + 3, 1, 12, 2, 4);
      block(sign * 52, 334, z, 4, 11, 1, 3);
    }
  }
  block(0, 319, 111, 134, 24, 5, 3);
  block(0, 319, 116, 128, 21, 6, 4);
  for (let j = -10; j <= 10; j++) block(j * 6, 308, 116, 0.8, 2, 6, 3);
  block(0, 319, 122, 134, 24, 2, 3, 0);
  for (const x of [-41, -26, -7, 0, 13, 36, 47]) {
    block(x, 319, 124, 1.2, 1.2, 31 - Math.abs(x) * 0.5, 3);
    block(x, 319, 125, 3.5, 4, 3, 3);
  }
  for (const z of [134, 143, 151]) block(0, 319, z, 18, 1, 1, 3);
  block(0, 782, 34, 58, 44, 32, 3, 0);
  block(0, 783, 66, 26, 28, 31, 6);
  block(0, 783, 97, 27, 29, 8, 5);
  for (let x = -9; x <= 9; x += 6) block(x, 783, 105, 3, 7, 4, 5);
  for (const sign of [-1, 1]) {
    block(54 * sign, 329, 63, 10, 22, 8, 6);
    for (const y of [76, 95, 109]) block(sign * 21, y, 40, 7, 8, 5, 5);
    for (let y = 168; y < 840; y += 22) block(sign * 64, y, 35, 0.6, 0.6, 3, 3);
    block(sign * 64, 503, 38, 0.6, 672, 0.45, 3);
    for (const y of [172, 318, 437, 571, 747, 846])
      block(sign * 64, y, 38, 1.6, 2, 1.4, 7);
  }
  // Bow safety rail follows the sheer rather than floating above the foredeck.
  for (const sign of [-1, 1]) {
    for (let i = 1; i <= 6; i++) {
      const [y0, w0] = sections[i - 1],
        [y1, w1] = sections[i];
      const rail = (y: number, w: number, h: number): Point => [
        w * sign,
        y,
        34 + Math.max(0, 138 - y) * 0.085 + h,
      ];
      for (const h of [1.6, 3.2])
        face(
          rail(y0, w0, h),
          rail(y1, w1, h),
          rail(y1, w1, h + 0.38),
          rail(y0, w0, h + 0.38),
          [sign, 0, 0],
          3,
        );
      block(sign * w0, y0, rail(y0, w0, 0)[2], 0.55, 0.55, 3.5, 3);
    }
    for (const y of [84, 115]) {
      block(sign * 13, y, 40, 9, 5, 3, 5);
      block(sign * 13, y, 43, 4, 4, 1, 6);
    }
    // Bridge wing, davits, pilot ladder and aft exhaust shields.
    // Wing railings and narrow companionways cast shadows across the bridge.
    for (let floor = 0; floor < 7; floor++) {
      const z = 47 + floor * 9;
      block(sign * 52.6, 325, z, 1.5, 21, 0.75, 3);
      block(sign * 53.2, 325, z + 3, 0.38, 21, 0.36, 3);
      for (const y of [315, 325, 335])
        block(sign * 53.2, y, z, 0.35, 0.35, 3, 3);
    }
    for (let y = 158; y < 776; y += 37) {
      block(sign * 63, y, 30, 2.1, 1.6, 5.3, 5);
      block(sign * 65, y, 35, 2.2, 3.5, 0.85, 3);
    }
    block(sign * 63, 319, 124, 3, 4, 2, 7);
    block(sign * 42, 319, 127, 6, 5, 3, 3);
    for (const y of [317, 340]) block(sign * 58, y, 63, 1.2, 1.2, 13, 3);
    for (let z = 37; z < 105; z += 3) block(sign * 51, 337, z, 1.5, 3, 0.45, 5);
    for (let z = 87; z < 98; z += 2) block(sign * 13, 783, z, 0.8, 21, 0.7, 5);
  }
  block(0, 65, 40, 2, 2, 42, 3);
  block(0, 65, 74, 14, 1, 1.5, 3);
  block(0, 65, 82, 2, 2, 2, 7);
  const portStart = data.length / stride;
  // Port coordinates use a 770-unit survey grid. The whole quay is raised;
  // the photograph supplies surface colour only, never the coastline.
  const apron = 2.35;
  // Material 50+ is ground (receives the projected shadows).
  // Kalibaru-inspired layout, not a survey. NPCT1: 850 m face, 32 ha,
  // nine ship-to-shore cranes. Long axis parallel to the access channel.
  // https://www.npct1.co.id/terminal-information
  block(568, 385, 0, 126, 770, apron, 50, 51);
  block(704, 385, 0, 146, 770, apron + 1.1, 50, 51);
  block(413, 385, 0, 112, 252, apron, 50, 51);
  block(450, 211, 0, 110, 96, apron, 50, 51);
  block(487, 500, apron - 1, 36, 8, 1, 50, 51);
  for (let x = 472; x < 504; x += 8) block(x, 500, 0, 1.5, 6, apron - 1, 50);
  for (const y of [496, 504]) block(487, y, apron, 36, 0.46, 0.5, 43);
  for (const [x, y, len] of [
    [357, 385, 252],
    [395, 211, 96],
    [505, 594, 352],
    [505, 81, 162],
  ]) {
    block(x, y, apron, 1.1, len, 0.32, 52);
    for (let j = y - len / 2 + 3; j < y + len / 2; j += 6) {
      block(x - 0.6, j, 0.12, 1.2, 1.2, 2.14, 42);
      block(x + 0.8, j, apron, 0.56, 0.7, 0.48, 41);
    }
  }

  // Post-Panamax gantry: paired legs and diagonal braces, working deck,
  // trolley, outboard stays, machinery house, navigation lights.
  const crane = (x: number, y: number, raised = false) => {
    for (const side of [-1, 1]) {
      const lane = y + side * 3.6;
      for (const offset of [1, 10]) {
        block(x + offset, lane, apron, 1.7, 3.4, 1.35, 42);
        block(x + offset, lane, apron + 1, 1, 1, offset === 1 ? 22 : 12, 40);
      }
      for (const [foot, top, height, width] of [
        [10, 1, 14, 0.9],
        [10, 1, 23, 0.52],
        ...(raised
          ? []
          : [
              [-20, 1, 23, 0.24],
              [-9, 1, 23, 0.21],
            ]),
        [16, 1, 23, 0.22],
      ]) {
        const z = apron + (foot === 10 ? 1 : 14);
        face(
          [x + foot, lane, z],
          [x + foot + width, lane, z],
          [x + top + width, lane, height + apron],
          [x + top, lane, height + apron],
          [0, side, 0],
          42,
        );
      }
      block(x + 8, lane, apron + 13, 18, 0.72, 1.1, 40);
      block(x + 8, lane, apron + 14.2, 18, 0.36, 0.2, 43);
      const tipX = raised ? -9 : -21,
        tipZ = raised ? 32 : 13;
      face(
        [x - 1, lane, apron + 13],
        [x + tipX, lane, apron + tipZ],
        [x + tipX, lane, apron + tipZ + 1],
        [x - 1, lane, apron + 14],
        [0, side, 0],
        41,
      );
      face(
        [x - 1, lane - 0.38, apron + 14],
        [x + tipX, lane - 0.38, apron + tipZ + 1],
        [x + tipX, lane + 0.38, apron + tipZ + 1],
        [x - 1, lane + 0.38, apron + 14],
        [0, 0, 1],
        43,
      );
      // Tapered bracing is visible even when looking along the boom.
      for (const dx of [1, 10]) {
        const leg = x + dx;
        face(
          [leg, lane, apron + 6],
          [leg, lane + side * 0.44, apron + 6],
          [leg, y + side * 0.66, apron + 13],
          [leg, y + side * 0.22, apron + 13],
          [1, 0, 0],
          40,
        );
        block(leg, lane, apron + 5.6, 1.22, 1.26, 0.51, 43);
      }
      face(
        [x + 1, lane, apron + 14],
        [x + 1, lane + side * 0.37, apron + 14],
        [x + 1, y - side * 3.3, apron + 23],
        [x + 1, y - side * 3.6, apron + 23],
        [1, 0, 0],
        42,
      );
      if (raised)
        face(
          [x + 1, lane, apron + 23],
          [x + 1, lane, apron + 23.32],
          [x - 9, lane, apron + 33.32],
          [x - 9, lane, apron + 33],
          [0, side, 0],
          42,
        );
    }
    const tip = raised ? -9 : -21;
    block(x + tip, y, apron + (raised ? 32 : 13), 0.8, 8, 1, 41);
    block(x + tip, y, apron + (raised ? 33 : 14), 0.55, 1, 0.55, 44);
    for (const end of [1, 14]) block(x + end, y, apron + 13, 0.7, 8, 0.7, 40);
    block(x + 1, y, apron + 22.6, 1.5, 8, 1, 41);
    block(x + 11, y, apron + 14, 6, 6, 2.8, 43);
    block(x + 10, y, apron + 17, 4, 5, 0.5, 41);
    for (const edge of [-3.6, 3.6]) {
      block(x + 1, y + edge, apron + 12.5, 1.3, 0.85, 0.55, 44);
      block(x + 9, y + edge, apron + 12.6, 1.3, 0.85, 0.45, 44);
    }
    // Cab, wheelhouse windows and maintenance walkways.
    block(x + 7.8, y, apron + 15, 0.53, 5.2, 1.24, 55);
    for (const side of [-1, 1]) {
      block(x + 1, y + side * 3.6, apron + 17, 2.3, 2.1, 0.45, 43);
      block(x + 1.6, y + side * 4.18, apron + 14, 0.48, 0.38, 8, 43);
      block(x + 10, y + side * 3.6, apron + 4, 2.8, 1.8, 0.48, 41);
    }
    const trolley = raised ? 4 : -6;
    block(x + trolley, y, apron + 11.7, 2.6, 4, 1.3, 43);
    for (const dy of [-1.6, 1.6])
      block(x + trolley, y + dy, apron + 8, 0.13, 0.13, 4, 42);
    block(x + trolley, y, apron + 7.6, 1.1, 4, 0.45, 41);
    block(x + 1, y, apron + 23.6, 0.65, 0.65, 0.75, 44);
  };
  for (const y of [272, 291, 315, 348, 371, 404, 445, 464, 488])
    crane(359, y, y === 291 || y === 315 || y === 404 || y === 488);
  for (const y of [48, 84, 114, 555, 598, 670, 693])
    crane(507, y, y === 84 || y === 670);

  // A block is a full stack; its shader breaks the exposed walls into
  // corrugated boxes. Leave service lanes between rows.
  function stack(x: number, y: number, w: number, d: number, seed: number) {
    const levels = 2 + (seed % 5);
    block(x, y, apron, w, d, levels * 1.17, 46, 47);
  }
  // Three yard blocks, separated by cross aisles. Leave a clear apron
  // between the waterside rail and the first row of yard gantries.
  for (let row = 0; row < 9; row++) {
    const x = 382 + row * 9.6;
    for (let zone = 0; zone < 3; zone++) {
      const y = 277 + zone * 80;
      for (let bay = 0; bay < 4; bay++) {
        const seed = 17 * row + 7 * zone + bay * 3;
        if (seed % 13 !== 0) stack(x, y + bay * 16, 5.6, 14.4, seed);
      }
      const j = y + ((row * 27 + zone * 19) % 48);
      for (const dx of [-3.55, 3.55]) block(x + dx, j, apron, 0.7, 3, 8.6, 40);
      block(x, j, apron + 8.6, 8.5, 3, 0.9, 41);
      block(x + 2, j, apron + 9.5, 2, 2, 0.8, 43);
    }
  }
  for (let y = 270; y < 510; y += 26) {
    block(374, y, apron, 0.28, 0.28, 12, 42);
    block(374, y, apron + 12, 2, 0.7, 0.45, 44);
    const x = 369 + (y % 3) * 2;
    block(x, y + 4, apron, 1, 4, 0.96, 8 + (y % 16));
    block(x, y + 1.5, apron, 1, 1, 1.22, 43);
  }
  for (let row = 0; row < 7; row++)
    for (let j = 0; j < 4; j++)
      stack(405 + row * 14, 179 + j * 20, 10, 16, row + 3 * j);
  for (let y = 14; y < 765; y += 21) stack(518, y, 7, 17, y);
  // Operations tower set behind the apron. Recessed glass between
  // cantilevered floors, a radio mast and a small service annex.
  const tower = 497,
    baseY = 225;
  block(tower, baseY, apron, 13, 16, 8, 54);
  block(tower, baseY, apron + 8, 5.5, 6.5, 16, 43);
  for (const z of [22, 25]) {
    block(tower, baseY, z, 10, 12, 0.55, 43);
    block(tower, baseY, z + 0.55, 9, 11, 2.45, 55);
  }
  block(tower, baseY, 28, 11, 13, 0.74, 43);
  block(tower, baseY, 28.74, 4, 6, 1.4, 40);
  block(tower, baseY, 30, 0.45, 0.45, 6.5, 42);
  block(tower, baseY, 36.5, 0.65, 0.65, 0.72, 44);
  // Gabled sheds with separated loading bays and skylights.
  for (let y = 37; y < 760; y += 58) {
    for (const x of [540, 584]) {
      if (x === 584 && y > 475) continue;
      const eave = apron + 5.5;
      block(x, y, apron, 35, 46, 5.5, 54);
      for (const shift of [-14, 0, 14]) {
        block(x + 4, y + shift, eave + 2, 3.6, 5, 1.8, 42);
        block(x + 4, y + shift, eave + 3.8, 4, 5.4, 0.4, 43);
        block(x - 18.2, y + shift, apron + 0.6, 1.8, 9, 0.84, 50);
        block(x - 18.2, y + shift, eave - 1.9, 0.8, 1.4, 0.48, 44);
      }
      for (const sign of [-1, 1]) {
        const u = x + sign * 18.5;
        face(
          [u, y - 24, eave],
          [u, y + 24, eave],
          [x, y + 24, eave + 3.5],
          [x, y - 24, eave + 3.5],
          [0.19 * sign, 0, 1],
          49,
        );
        face(
          [x - 18, y + 23 * sign, eave],
          [x + 18, y + 23 * sign, eave],
          [x, y + 23 * sign, eave + 3.5],
          [x, y + 23 * sign, eave + 3.5],
          [0, sign, 0],
          48,
        );
      }
      block(x - 18, y, eave - 2, 4, 44, 0.5, 43);
    }
  }
  // Tank farm with curved steel shells and raised rims.
  for (let n = 0; n < 12; n++) {
    const x = 578 + 25 * (n % 2),
      y = 504 + 40 * Math.floor(n / 2);
    const roof = apron + 10 + 3 * (n % 3);
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8,
        b = ((j + 1) * Math.PI) / 8;
      const rim = (t: number, z: number): Point => [
        x + 10 * Math.cos(t),
        y + 10 * Math.sin(t),
        z,
      ];
      face(
        rim(a, apron),
        rim(b, apron),
        rim(b, roof),
        rim(a, roof),
        [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
        45,
      );
      face(
        rim(a, roof),
        rim(b, roof),
        [x, y, roof + 1],
        [x, y, roof + 1],
        [0, 0, 1],
        43,
      );
    }
  }
  // The waterfront rises through a serviced industrial strip to a hazy ridge.
  for (let row = 0; row < 5; row++) {
    for (let k = 0; k < 31; k++) {
      if ((row + k) % 7 === 0) continue;
      const x = 647 + 26 * row,
        y = 16 + 24 * k;
      const seed = (row * 13 + k * 37) % 23;
      const h =
        5 +
        seed * 0.52 +
        (seed % 6 === 1 ? 10 : 0) +
        (row > 1 && k > 11 && k < 23 ? 1.15 * (seed % 19) : 0);
      if (h > 18) {
        block(x, y, apron + 1.1 + h, 9, 8, 3, 48, 49);
        block(x, y, apron + 4 + h, 4, 6, 1.5, 40);
        if (seed % 2 === 1) {
          block(x, y, apron + 5.5 + h, 0.54, 0.54, 4.6, 42);
          block(x, y, apron + 10 + h, 0.72, 0.72, 0.6, 44);
        }
      }
      block(x, y, apron + 1.1, 12 + (seed % 9), 12 + (seed % 8), h, 48, 49);
      if (seed % 3 === 0 && h <= 18)
        block(x + 1, y, apron + 1.1 + h, 6, 8, 2, 48);
    }
  }
  const ridge = (i: number, j: number): Point => {
    const x = 777 + i * 31,
      y = j * 22;
    const rise =
      Math.sin(i * 0.65 + j * 0.45) * 7 +
      Math.sin(i * 0.47 - j * 0.25) * 11 +
      Math.sin(i * 3.7 + j * 4) * 3;
    return [
      x,
      y,
      i === 0
        ? apron + 1.1
        : Math.max(0, 6 + i * 3.1 + rise) * Math.min(1, j / 5, (35 - j) / 5),
    ];
  };
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 35; j++) {
      const a = ridge(i, j),
        b = ridge(i + 1, j),
        c = ridge(i + 1, j + 1),
        d = ridge(i, j + 1);
      face(a, b, c, d, [(a[2] - b[2]) / 31, (a[2] - d[2]) / 22, 1], 53);
    }
  return { mesh: new Float32Array(data), portStart };
}
