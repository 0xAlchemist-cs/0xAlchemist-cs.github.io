import { worldNetwork } from './voyage-network';
import fragment from './voyage.frag?raw';
import vertex from './voyage.vert?raw';
import { freighter, stride } from './freighter';
export async function sail(
  canvas: HTMLCanvasElement,
  plates: HTMLImageElement[],
  pause: HTMLButtonElement,
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return; // The photograph underneath also serves as the still version.
  // CPU rasterizers cannot afford the second geometry pass or full-size shadows.
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    info &&
    /swiftshader|llvmpipe|software rasterizer|basic render driver/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  const shadowSize = software ? 256 : 1024;
  const program = gl.createProgram()!;
  const sunlight = `precision highp float;
uniform float vertical;
const float sunBearing=3.86;
const float sunAltitude=.173;
vec3 sunVector(){
  return normalize(vec3(sin(sunBearing),-cos(sunBearing),tan(sunAltitude)));
}
// Port and vessel have independent origins, one light and no overlapping
// shadows. Two halves of a single texture hold their ground projections.
vec2 groundUV(vec2 p,bool yard){
  return yard ? vec2(.5,0.)+(p+vec2(7.3,5.5))/vec2(13.,10.)
              : (p+vec2(.2,1.18))/vec2(2.,1.7);
}
`;
  function shader(type: number, source: string) {
    const unit = gl!.createShader(type)!;
    gl!.shaderSource(unit, sunlight + source);
    gl!.compileShader(unit);

    gl!.attachShader(program, unit);
  }
  shader(gl.VERTEX_SHADER, vertex);
  shader(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  if (parallel) {
    while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
      await new Promise(requestAnimationFrame);
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const { mesh, portStart } = freighter(Boolean(software));
  const count = mesh.length / stride - 3;
  const portCount = mesh.length / stride - portStart;
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  ['vertex', 'normal', 'finish'].forEach((name, i) => {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, gl.FLOAT, false, stride * 4, i * 12);
  });
  ['ocean', 'port', 'earth', 'strait', 'crates', 'noiseMap'].forEach(
    (name, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.uniform1i(gl.getUniformLocation(program, name), i);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      if (i !== 5) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        plates[i],
      );
      if (i === 5) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
      }
    },
  );
  const time = gl.getUniformLocation(program, 'time');
  const frame = gl.getUniformLocation(program, 'frame');
  // One rig, sampled in viewport units. No scene owns its own scroll handler.
  const camera = gl.getUniformLocation(program, 'camera');
  const radius = gl.getUniformLocation(program, 'radius');
  const brief = canvas.closest<HTMLElement>('#pitch')!;
  const network = brief.querySelector<SVGSVGElement>('.network')!;
  const longitude = gl.getUniformLocation(program, 'longitude');
  const project = worldNetwork(network);
  const origin = (106.85 * Math.PI) / 180;
  gl.uniform1f(longitude, origin);
  let turn = 0,
    dragX = 0,
    dragging = false,
    zoom = 1;
  network.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    network.setPointerCapture(event.pointerId);
    dragX = event.clientX;
    dragging = true;
  };
  network.onpointermove = (event) => {
    if (!network.hasPointerCapture(event.pointerId)) return;
    turn -= ((event.clientX - dragX) * 2) / globeSize;
    dragX = event.clientX;
    if (paused) locate();
  };
  network.onlostpointercapture = () => {
    dragging = false;
  };
  network.onkeydown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn += event.key === 'ArrowLeft' ? -0.16 : 0.16;
    if (paused) locate();
  };
  const marker = brief.querySelector<HTMLElement>('.anchor-label')!;
  const harbor = gl.getUniformLocation(program, 'harbor');
  const copy = [...brief.querySelectorAll<HTMLElement>('.chapter .copy')];
  const compose = matchMedia('(min-height:620px)');
  const lens = gl.getUniformLocation(program, 'lens');
  const focal = gl.getUniformLocation(program, 'focal');
  const viewport = gl.getUniformLocation(program, 'viewport');
  const vertical = gl.getUniformLocation(program, 'vertical');
  const length = 836 / 1024;
  const span = 10 * length;
  // Fixed light + rigid meshes: project once, then move the water and hull
  // relative to the stationary quay without re-rendering shadow maps.
  gl.uniform4f(harbor, 0.15, 0.5, span, 0);
  const mask = gl.createTexture();
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, mask);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    shadowSize * 2,
    shadowSize,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null,
  );
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const ground = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, ground);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    mask,
    0,
  );
  gl.viewport(0, 0, shadowSize * 2, shadowSize);
  // Store the highest sun-facing point along each ray in G, alongside
  // the projected silhouette in R. Both are static in vessel coordinates.
  const caster = gl.createRenderbuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, caster);
  gl.renderbufferStorage(
    gl.RENDERBUFFER,
    gl.DEPTH_COMPONENT16,
    shadowSize * 2,
    shadowSize,
  );
  gl.framebufferRenderbuffer(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    caster,
  );
  gl.enable(gl.DEPTH_TEST);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(vertical, 0);
  gl.drawArrays(gl.TRIANGLES, 3, count);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(ground);
  gl.deleteRenderbuffer(caster);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program, 'shadows'), 7);
  const reflection = gl.createFramebuffer();
  const reflected = gl.createTexture();
  const depth = gl.createRenderbuffer();
  let mirrorWidth = 0,
    mirrorHeight = 0;
  gl.activeTexture(gl.TEXTURE6);
  gl.uniform1i(gl.getUniformLocation(program, 'reflection'), 6);
  gl.bindTexture(gl.TEXTURE_2D, reflected);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, reflection);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    reflected,
    0,
  );
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.framebufferRenderbuffer(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    depth,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // Cubic B-spline controls at half-chapter intervals. The arc carries on
  // around the bow as we climb above the quay instead of reversing into a spin.
  // log range, azimuth, elevation, aim Y/Z, shift X/Y, focal length
  const controls = [
    [0.724, 4.05, 0.112, -0.069, 0.056, -0.076, -0.096, 1.105],
    [0.87, 3.08, 0.32, -0.118, 0.069, 0.016, -0.025, 1.3],
    [0.73, 1.97, 0.014, 0.01, 0.053, 0, 0.066, 1.32],
    [0.89, 1.12, 0.43, -0.105, 0.062, 0.01, 0.022, 1.25],
    [0.48, 0.205, 1.38, -0.135, 0.063, 0, 0, 1.23],
    [1.87, -0.75, 1.56, 0, 0.031, 0, 0, 1.27],
    [7.66, 4.68, 1.48, 0, 0.025, 0, 0.085, 1.36],
    [1.45, 4.35, 0.71, -0.034, 0.041, -0.037, 0.018, 1.31],
    [0.411, 3.99, -0.136, -0.224, 0.065, -0.31, -0.052, 1.13],
    [1.69, 3.43, 0.642, -0.026, 0.045, -0.078, -0.038, 1.24],
    [5.92, 3.11, 1.538, 0, 0.024, 0, 0, 1.35],
    [10.75, 2.93, 1.57, 0, 0, 0, 0, 1.35],
    [16, 2.93, 1.57, 0, 0, 0, 0, 1.35],
  ];
  // Unwrap bearings at north so the camera keeps rounding the bow.
  for (const control of controls.slice(6)) control[1] -= 2 * Math.PI;
  for (const control of controls) control[0] = Math.log(control[0]);
  // Extrapolate the opening tangent to hit the exact hero framing.
  controls.unshift(controls[0].map((value, i) => 2 * value - controls[1][i]));
  let visible = false,
    paused = false,
    elapsed = 0,
    last = 0,
    raf = 0;
  let w = 1,
    h = 1,
    progress = 0,
    target = 0,
    velocity = 0;
  let restingInk = 0;
  let previous = -1,
    globeSize = 0;
  function drawScene(
    context: WebGLRenderingContext,
    offset: number,
    stretch: number,
  ) {
    context.drawArrays(context.TRIANGLES, 3, portStart - 3);
    if (offset > span * 1.1) return;
    context.drawArrays(context.TRIANGLES, portStart, portCount);
    if (offset < 0 || stretch > 0) {
      context.uniform4f(
        harbor,
        0.15,
        0.5,
        span,
        offset + (offset < 0 ? span : -span),
      );
      context.drawArrays(context.TRIANGLES, portStart, portCount);
      context.uniform4f(harbor, 0.15, 0.5, span, offset);
    }
  }
  const opening = canvas.parentElement!.querySelector('video')!;
  let blend = 0,
    sourceAspect = 0;
  const draw = (now: number) => {
    const dt = last ? Math.min(software ? 120 : 34, now - last) : 0;
    // Frames were rendered at 30 fps from this camera. Warm the GPU behind
    // the moving shot, then dissolve before easing out of object-fit: cover.
    if (!opening.hidden) {
      if (
        !sourceAspect &&
        opening.videoWidth &&
        opening.currentTime &&
        target < 1
      ) {
        sourceAspect = opening.videoWidth / opening.videoHeight;
        progress = 0;
      }
      if (sourceAspect && !paused && target < 1) {
        elapsed = opening.currentTime * 1000 + 17;
        blend += dt;
        canvas.style.opacity = String(Math.min(1, blend / 160));
        progress = 0;
        velocity = 0;
      } else blend = 1000;
      if (blend >= 160) {
        opening.pause();
        opening.hidden = true;
        canvas.style.opacity = '1';
      }
    } else if (!paused) {
      elapsed += dt;
      blend += dt;
    }
    const cameraDt = software && last ? now - last : dt;
    last = now;
    // Closed-form critically damped motion: a wheel notch changes the target,
    // not the camera pose. Native scrolling and keyboard navigation stay intact.
    const diff = progress - target;
    // Soften the angular acceleration of wheel notches; use a little
    // more runway for large touchpad flicks through the two crane shots.
    const damping = 112 + 36 * Math.min(1, diff * diff);
    const decay = Math.exp(-cameraDt / damping);
    const impulse = velocity + diff / damping;
    progress = target + (diff + impulse * cameraDt) * decay;
    velocity = (velocity - (impulse * cameraDt) / damping) * decay;
    if (Math.abs(progress - target) < 0.0001 && Math.abs(velocity) < 0.00001) {
      progress = target;
      velocity = 0;
    }
    // Adjacent spans share position, velocity and acceleration.
    const phase = Math.min(controls.length - 3, progress * 2);
    const i = Math.min(Math.floor(phase), controls.length - 4);
    const t = phase - i;
    const a = (1 - t) ** 3 / 6,
      d = t ** 3 / 6;
    const b = (4 - 6 * t * t + 3 * t ** 3) / 6,
      c = 1 - a - b - d;
    const track = (j: number) =>
      a * controls[i][j] +
      b * controls[i + 1][j] +
      c * controls[i + 2][j] +
      d * controls[i + 3][j];
    let aspect = w / h;
    if (sourceAspect) {
      const mix = Math.max(0, Math.min(1, (blend - 160) / 820));
      aspect =
        sourceAspect + (aspect - sourceAspect) * mix * mix * (3 - 2 * mix);
      const crop = Math.min(1, aspect / (w / h));
      gl.uniform2f(frame, (w / h) * crop, crop);
      if (mix === 1) sourceAspect = 0;
    }
    const portrait = Math.max(0, Math.min(1, (1.25 - aspect) / 0.65));
    const intro = Math.max(0, 1 - progress) ** 2;
    const seconds = elapsed / 1000;
    // Slow bow orbit and crane rise ease out as the reader takes the wheel.
    const drift = Math.sin(seconds * 0.17) * intro;
    const azimuth =
      track(1) - intro * 0.38 * Math.max(0, 1 - aspect) - 0.106 * drift;
    const elevation = track(2) + 0.022 * drift;
    const distance = Math.exp(track(0)) * (1 - 0.042 * drift);
    const clearance =
      (0.22 +
        0.09 * portrait +
        0.71 * Math.sqrt(Math.sin(azimuth) ** 2 + 0.005)) /
      aspect;
    const height =
      (distance + clearance + Math.hypot(distance - clearance, 0.1)) / 2;

    // A continuous run at 0.038 hull lengths/s. Scrolling changes the shot
    // and the part of the voyage, never the ship's throttle.
    const run = seconds * 0.038 * length;
    const remaining = 5 - progress;
    // Reach the long side of the terminal before the camera rises.
    const alongTrack =
      length *
        (remaining * (0.92 + 0.59 * remaining + 0.046 * remaining * remaining) -
          1.63) -
      run;

    // At long reading stops, bring the next stretch of quay into range
    // before the current one passes astern. A shared edge joins both meshes.
    const stretch = Math.max(0, Math.round(-alongTrack / span));
    const offset = alongTrack + span * stretch;
    // Dolly first follows loosely, then catches up. Its maximum relative
    // speed is lower than the vessel's, so the quays never drift backwards.
    const lead =
      0.095 * Math.sin(seconds * 0.255 - 0.68) +
      0.012 * Math.sin(seconds * 0.385);
    const follow =
      lead *
      (1 - 0.41 * intro) *
      (1 - 0.65 * portrait) *
      Math.min(1, height / 0.86);
    gl.uniform1f(time, seconds);
    gl.uniform4f(camera, progress, height, azimuth, elevation);
    gl.uniform4f(
      lens,
      track(3) + follow,
      track(4),
      track(5) * (1 - portrait),
      track(6) -
        portrait * (0.043 - 0.081 * intro) * Math.max(0, 1 - progress / 5),
    );
    gl.uniform1f(focal, track(7));
    gl.uniform4f(harbor, 0.15, 0.5, span, offset);
    // When scrolling stops mid-fade, restore only the nearest caption.
    const nearest = Math.round(progress);
    const stopped =
      Math.abs(progress - target) < 0.002 && Math.abs(velocity) < 0.00002;
    const oldInk = restingInk;
    restingInk = paused
      ? 1
      : stopped
        ? Math.min(1, restingInk + dt / 200)
        : Math.max(0, restingInk - dt / 90);
    if (progress !== previous || oldInk !== restingInk) {
      if (compose.matches && CSS.supports('animation-timeline: view()')) {
        copy.forEach((grid, index) => {
          const t = Math.min(
            1,
            Math.max(
              index === nearest ? restingInk : 0,
              (0.5 - Math.abs(progress - index)) / 0.15,
            ),
          );
          const opacity = t > 0 ? '1' : '0';
          if (grid.style.opacity !== opacity) grid.style.opacity = opacity;
          if (t > 0) {
            const ink = String(t * t * (3 - 2 * t));
            if (grid.style.getPropertyValue('--ink') !== ink)
              grid.style.setProperty('--ink', ink);
          }
        });
      }
    }
    if (progress !== previous) {
      canvas.parentElement!.style.setProperty(
        '--horizon',
        String(Math.max(0.006, Math.min(1, (0.62 - elevation) / 0.4))),
      );
      const orbit = Math.max(0, Math.min(1, (progress - 5.28) / 1.72));
      zoom = Math.exp(2.75 * (1 - orbit) ** 2);
      gl.uniform1f(radius, (globeSize * zoom) / (2 * h));
      // Keep the orbital overlay at a fixed raster size while the camera lifts.
      network.classList.toggle('orbiting', progress >= 6.86);
      network.setAttribute('tabindex', progress >= 6.86 ? '0' : '-1');
      if (progress >= 5.8 || previous >= 5.8) {
        network.style.transform = 'translate(-50%, -50%) scale(' + zoom + ')';
        network.style.opacity = String(
          Math.max(0, Math.min(0.995, (progress - 5.8) * 3)),
        );
      }
      if (progress < 5.8) {
        gl.uniform1f(longitude, origin);
        marker.style.opacity = '0';
      }
      previous = progress;
    }
    // Ease out of the Jakarta lock only at the end of the pull-back.
    // Turn the globe and overlays together, even when scrolling has stopped.
    if (progress >= 5.8) {
      const unlock = Math.max(0, Math.min(1, (progress - 6.24) / 0.62));
      const blend = unlock * unlock * (3 - 2 * unlock);
      if (!dragging && !paused && unlock === 1) turn -= dt * 0.000058;
      // Returning to the port follows the short arc back to Jakarta.
      const angle = origin + Math.atan2(Math.sin(turn), Math.cos(turn)) * blend;
      gl.uniform1f(longitude, angle);
      const jakarta = project(angle);
      const pixels = globeSize * zoom * 0.5;
      marker.style.translate = `${jakarta.x * pixels}px ${jakarta.y * pixels}px`;
      marker.style.opacity = String(
        Math.max(0, Math.min(1, (progress - 5.8) * 4, jakarta.z * 5)),
      );
    }
    // Reproject both moving geometry and its water reflection each frame.
    if (!software && elevation < 0.86) {
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, reflection);
      gl.viewport(0, 0, mirrorWidth, mirrorHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform1f(vertical, -1);
      drawScene(gl, offset, stretch);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.bindTexture(gl.TEXTURE_2D, reflected);
    }
    gl.uniform1f(vertical, 1);
    gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (progress < 5.46) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      drawScene(gl, offset, stretch);
    }
    canvas.style.visibility = 'visible';
    if (!paused) raf = requestAnimationFrame(draw);
  };
  const locate = () => {
    if (!visible || motion.matches) return;
    const start = brief.getBoundingClientRect().top;
    target = Math.max(0, Math.min(7, (-7 * start) / (brief.offsetHeight - h)));
    if (!last || paused) {
      progress = target;
      velocity = 0;
    }
    if (paused) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    }
  };
  const update = () => {
    cancelAnimationFrame(raf);
    last = 0;
    previous = -1;
    pause.hidden = motion.matches;
    if (motion.matches || !compose.matches) {
      for (const grid of copy) {
        grid.style.removeProperty('opacity');
        grid.style.removeProperty('--ink');
      }
    }
    if (motion.matches) {
      opening.pause();
      opening.hidden = true;
      canvas.style.visibility = 'hidden';
      canvas.parentElement!.style.removeProperty('--horizon');
    }
    if (visible && !motion.matches && !document.hidden) {
      locate();
      if (!paused) raf = requestAnimationFrame(draw);
    }
  };
  new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(
      devicePixelRatio,
      1.5,
      1920 / Math.max(w, h),
      Math.sqrt((software ? 81000 : 1750000) / (w * h)),
    );
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    mirrorWidth = software ? 1 : Math.ceil(canvas.width / 2);
    mirrorHeight = software ? 1 : Math.ceil(canvas.height / 2);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      mirrorWidth,
      mirrorHeight,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.renderbufferStorage(
      gl.RENDERBUFFER,
      gl.DEPTH_COMPONENT16,
      mirrorWidth,
      mirrorHeight,
    );
    gl.uniform2f(frame, w / h, 1);
    gl.uniform2f(viewport, canvas.width, canvas.height);
    globeSize = w < h ? Math.min(0.43 * h, 0.68 * w) : 0.92 * h;
    network.style.width = globeSize + 'px';
    network.style.opacity = '0';
    previous = -1;
    update();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  pause.onclick = () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', String(paused));

    pause.textContent = paused ? '▶' : 'Ⅱ';
    update();
  };
  document.addEventListener('scroll', locate, { passive: true });
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);
}
