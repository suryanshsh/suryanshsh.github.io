(function () {
  "use strict";

  const canvas = document.getElementById("city");
  const hero = document.getElementById("top");
  const trace = document.querySelector(".trace");
  const viewport = canvas.parentElement;
  const field = document.getElementById("field");
  const coordinates = document.getElementById("coordinates");
  const probes = hero.querySelector(".probes");
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pinned = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 600px)");
  const mint = "#83ffae";
  const coral = "#ff7754";
  const pointer = { x: 0, y: 0 };
  const trail = [];
  let width, height, cx, cy, radius, horizon, scale, space;
  let skyline, foreground, seed;
  let frame, last = 0, time = 0, pan = 0, tilt = 0;
  let visible = false;
  const lights = [];
  const particles = [];
  const markers = Array.from(probes.children);

  // The same point IDs travel through every scene. Scroll is the camera clock;
  // ambient time only drives the small motions within each formation.
  const vertex = `#version 300 es
    precision highp float;
    uniform vec2 resolution, center, pointer, cursor;
    uniform float t, radius, flight, chapter, density, bloom, intro, burst, gain;
    out vec4 tint;
    const float TAU = 6.2831853;
    mat2 rot(float angle) {
      float a = cos(angle), b = sin(angle);
      return mat2(a, b, -b, a);
    }
    float rand(float n) {
      vec3 p = fract(vec3(n) * vec3(.1031,.1030,.0973));
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }
    void main() {
      float id = float(gl_VertexID) * (1. + 6. * bloom);
      float u = mod(id, 640.) / 640.;
      float band = floor(id / 640.);
      float a = rand(band + 23.), b = rand(id + 10.), h = rand(id * .17);
      float theta = TAU * (u + t * .018);
      float angle = band * 2.39996 + theta * 4. + t * .19;
      float strand = .285 * sqrt(a) * (1. + .19 * cos(theta * 5. + t));
      float r = .88 + .31 * cos(3. * theta) + strand * cos(angle);
      vec3 knot = vec3(r * cos(2. * theta), r * sin(2. * theta), .52 * sin(3. * theta) + strand * sin(angle));
      knot.yz = rot(.35 + .27 * sin(t * .32) + pointer.y * .3) * knot.yz;
      knot.xz = rot(.32 * cos(t * .18) + pointer.x * .5) * knot.xz;
      knot.xy = rot(t * .065 + .55 + flight * 1.6) * knot.xy;
      if (a > .94) {
        knot = vec3(1.67 * cos(theta), .40 * sin(theta), 1.1 * sin(theta));
        knot.xy = rot(-.38 + .85 * rand(band)) * knot.xy;
      }
      float travel = fract(h + t * .07);
      vec3 tunnel = vec3(cos(theta), sin(theta), travel) * (1. + 5. * travel);
      vec3 stream = vec3(2.9 * fract(u + .15 * t + a) - 1.45, a - .5, h - .5);
      stream.yz = rot(2.5 * stream.x - t * .8) * stream.yz;
      stream.y += .52 * sin(3. * stream.x + t * .86 + floor(a * 4.) * .54);
      stream.z += .34 * cos(3. * stream.x + t * .86);
      float section = floor(u * 5.);
      float f = fract(u * 5.);
      vec2 start = vec2(mod(band, 9.) / 4. - 1., floor(a * 7.) / 3. - 1.);
      vec2 finish = vec2(floor(rand(band + section) * 9.) / 4. - 1., floor(rand(band + 52. + section) * 7.) / 3. - 1.);
      vec3 model = vec3(.53 * (section + f - 2.5), mix(start, finish, f));
      model.yz = rot(.13 * t) * model.yz;
      model.xz = rot(.34 * sin(t * .41)) * model.xz;
      float v = h * 2. - 1.;
      vec3 world = vec3(sqrt(1. - v*v) * vec2(cos(theta), sin(theta)), v);
      world.yz = rot(1.13) * world.yz;
      world.xz = rot(t * .13) * world.xz;
      float side = mod(band, 2.) > .5 ? 1. : -1.;
      vec3 compare = world * .91;
      compare.x += side * (.49 + .14 * sin(t));
      compare.xy = rot(-.26) * compare.xy;
      if (a < .28) {
        world = vec3(cos(theta), sin(theta), 0.) * (1.27 + .26 * sin(theta * 2.));
        world.yz = rot(band * .5) * world.yz;
        world.xy = rot(t * .14 + band) * world.xy;
      }
      float train = smoothstep(.60, 1.28, chapter);
      float judge = smoothstep(1.60, 2.30, chapter);
      float ship = smoothstep(2.58, 3.30, chapter);
      vec3 story = mix(mix(mix(stream, model, train), compare, judge), world * 1.18, ship);
      float zoom = smoothstep(.01, .70, flight);
      vec3 p = mix(knot * (1. + zoom * 2.), tunnel, smoothstep(.18,.6,flight));
      p = mix(p, story, smoothstep(.57, 1., flight));
      p.xy += (1. - intro) * vec2(b - .5,h - .5) * 6.;
      p += burst * vec3(b - .5, h - .5, a) * (1. + 2. * sin(id));
      p.xy += vec2(sin(t + id), cos(t * .8 + id)) * (.006 + .008 * h);
      float focus = clamp(.78 + p.z * .32, .26, 1.3);
      float speed = fract(3. * u - t * .19 + a * .17);
      float beam = pow(speed, 14.);
      float spark = step(.985, b);
      float hot = max(step(.974,a), judge * (1. - ship) * step(0., side));
      vec3 color = mix(vec3(.12,1.,.57), vec3(.79,1.,.92), .66 * h + .28 * beam);
      color = mix(color, vec3(1.,.29,.09), hot);
      float intensity = (.15 + b * .36 + beam * .55 + spark) * focus;
      intensity *= 1. - .35 * train * (1. - judge);
      if (a > .94 && flight < .5) intensity *= .42;
      vec2 xy = center + p.xy * radius * (1. + clamp(p.z,-2.,2.) * .09);
      vec2 delta = xy - cursor;
      float lens = 1. - smoothstep(0., 98., length(delta));
      xy += delta * lens * .95;
      intensity += lens * .36;
      gl_Position = vec4((xy / resolution * 2. - 1.) * vec2(1.,-1.),0.,1.);
      gl_PointSize = density * (1.18 + spark * 1.95 + .66 * beam) * (1. + bloom * 3.5);
      tint = vec4(color, .85) * intensity * mix(1., .32, bloom) * intro * gain;
    }`;
  const fragment = `#version 300 es
    precision mediump float;
    in vec4 tint;
    out vec4 color;
    void main() {
      vec2 p = gl_PointCoord * 2. - 1.;
      color = tint * max(0., 1. - dot(p,p));
    }`;

  const gl = field.getContext("webgl2", { antialias: false, depth: false, alpha: true });
  let program;
  const uniforms = {};
  function initField() {
    if (!gl) return;
    program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Particle shader:", gl.getShaderInfoLog(shader));
        program = null;
        return;
      }
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Particle program:", gl.getProgramInfoLog(program));
      program = null;
      return;
    }
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (const name of ["resolution", "center", "pointer", "cursor", "t", "radius", "flight", "chapter", "density", "bloom", "intro", "burst", "gain"]) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
  }
  initField();
  field.addEventListener("webglcontextlost", function (event) {
    event.preventDefault();
    program = null;
  });
  field.addEventListener("webglcontextrestored", function () { initField(); resize(); });

  let burstTime = -10, slowFrames = 0, economical = false;
  function drawField(x, y, size, flight, chapter) {
    gl.viewport(0, 0, field.width, field.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform2f(uniforms.center, x, y);
    gl.uniform2f(uniforms.pointer, pan, tilt);
    const cursor = trail[trail.length - 1];
    if (cursor && !motion.matches && flight < .1) gl.uniform2f(uniforms.cursor, cursor.x, cursor.y);
    else gl.uniform2f(uniforms.cursor, -500, -500);
    gl.uniform1f(uniforms.t, time);
    gl.uniform1f(uniforms.radius, size);
    gl.uniform1f(uniforms.density, scale * Math.max(.88, Math.min(1.6, size / 116)));
    gl.uniform1f(uniforms.flight, flight);
    gl.uniform1f(uniforms.chapter, chapter);
    gl.uniform1f(uniforms.burst, motion.matches ? 0 : Math.sin(Math.min(1, (time - burstTime) * .9) * Math.PI));
    gl.uniform1f(uniforms.intro, motion.matches || flight > 0 ? 1 : 1 - .16 * (1 - Math.min(1, time / .95)) ** 3);
    gl.uniform1f(uniforms.gain, economical ? 1.7 : 1);
    const points = (width < 760 ? 23040 : 57600) / (economical ? 2 : 1);
    for (const halo of [1, 0]) {
      gl.uniform1f(uniforms.bloom, halo);
      gl.drawArrays(gl.POINTS, 0, halo ? Math.floor(points / 7) : points);
    }
  }

  function random() {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  }

  function glow(c, x, y, size, color) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = gradient;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }

  // Cache the racks and their tiny components separately from the moving lights.
  function layer() {
    const surface = document.createElement("canvas");
    surface.width = canvas.width;
    surface.height = canvas.height;
    const c = surface.getContext("2d");
    c.scale(scale, scale);
    return c;
  }

  function rack(c, x, y, w, depth) {
    const cell = Math.max(2, Math.floor(w / (8 + random() * 8)));
    const side = Math.floor(w * .21);
    const accent = random() < .18 ? coral : mint;
    c.fillStyle = ["#285053", "#153539", "#0b232b", "#06171e"][depth];
    c.fillRect(x, y, w, height - y);
    c.fillRect(x + w * .08, y - cell, w * .56, cell);
    if (random() < .6) {
      const mast = Math.floor(cell * (2 + random() * 6));
      c.fillRect(x + side, y - mast, 2, mast);
      c.fillStyle = accent;
      c.fillRect(x + side, y - mast, 2, 2);
    }
    c.fillStyle = "#010a1577";
    c.fillRect(x, y, side, height - y);
    c.fillStyle = "#74edbb4d";
    c.fillRect(x + side, y, w - side, 1);
    c.fillRect(x + side, y, 1, height - y);
    if (depth >= 2) {
      c.fillStyle = "#061118";
      c.fillRect(x + 2, y + cell, side - 4, cell * 12);
      c.fillStyle = "#8bedb1";
      c.font = "8px monospace";
      c.fillText(String(Math.floor(random() * 90 + 10)), x + 3, y + cell + 9);
      for (let i = 0; i < 14; i++) c.fillRect(x + 4, y + cell + 15 + i * 3, side * random() * .55, 1);
    }

    for (let row = y + cell; row < height; row += cell) {
      const lit = random() > .69;
      for (let col = x + side + 2; col < x + w - cell + 1; col += cell) {
        const value = random();
        if (value < .34) continue;
        c.fillStyle = lit && value > .54 ? accent : "#72c4a9";
        c.globalAlpha = (lit ? .18 + random() * .62 : random() * .21) * (depth === 0 ? .55 : 1);
        c.fillRect(col, row, cell - 1, value > .82 ? cell - 1 : Math.max(1, cell * .32));
        if (cell > 5 && value > .82) {
          c.fillStyle = "#071a22";
          c.fillRect(col + 2, row, 1, cell);
          c.fillRect(col, row + cell / 2, cell, 1);
        }
        if (depth > 0 && value > .983) {
          lights.push({ x: col, y: row, size: cell, color: accent, phase: random() * 10, near: depth >= 2 });
        }
      }
      c.globalAlpha = 1;
      if (random() < .18) {
        c.fillStyle = "#040f19ab";
        c.fillRect(x, row, w, cell);
        row += cell;
      }
    }
    if (depth < 2) return;
    // Receding inward face with separate cooling fins and fibre runs.
    const edge = x < cx ? x + w : x;
    const run = (cx - edge) * (.095 + random() * .11);
    const slope = (horizon - y) * run / (cx - edge);
    c.save();
    c.translate(edge, y);
    c.transform(run, slope, 0, 1, 0, 0);
    const bevel = c.createLinearGradient(0, 0, 1, 0);
    bevel.addColorStop(0, "#183a3d");
    bevel.addColorStop(.08, "#0a1922");
    bevel.addColorStop(1, "#1f4445");
    c.fillStyle = bevel;
    c.fillRect(0, 0, 1, height - y);
    for (let row = 4; row < height - y; row += 5) {
      c.fillStyle = row % 40 === 4 ? "#417b6a" : "#020e17";
      c.fillRect(.07, row, .9, 3);
      if (random() < .22) {
        c.fillStyle = accent;
        c.fillRect(.8, row, .13, 1);
      }
    }
    c.fillStyle = "#8effba77";
    c.fillRect(.98, 0, .02, height - y);
    c.fillRect(0, 0, 1, 1);
    c.restore();
  }

  function buildCity() {
    const far = layer();
    const near = layer();
    const sky = far.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#09161d");
    sky.addColorStop(.34, "#0b222d");
    sky.addColorStop(horizon / height, "#306259");
    sky.addColorStop(1, "#07141a");
    far.fillStyle = sky;
    far.fillRect(0, 0, width, height);
    glow(far, cx, horizon, width * .38, "#78ffbf7d");
    for (let i = 0; i < 65; i++) {
      const x = cx + (random() - .5) * width * 1.3;
      const light = far.createLinearGradient(x, 0, x, horizon);
      light.addColorStop(0, "#72ffcd00");
      light.addColorStop(1, "#72ffcd0b");
      far.beginPath();
      far.moveTo(x, 0);
      far.lineTo(x + random() * width * .08, 0);
      far.lineTo(cx + (x - cx) * .48, horizon);
      far.fillStyle = light;
      far.fill();
    }

    for (let i = 0; i < 200; i++) {
      const x = random() * width;
      const y = cy - radius * 1.75 + random() * radius * 3;
      far.fillStyle = "#9cffce0d";
      far.fillRect(x, y, random() * 20, random() * 14);
      far.fillRect(x, y, 1, random() * 150);
    }
    for (let depth = 0; depth < 4; depth++) {
      const c = depth < 2 ? far : near;
      const unit = Math.max(12, Math.min(width / 64, 32)) * [1, 1.8, 3.4, 5.8][depth];
      for (const sign of [-1, 1]) {
        let offset = width * [0, .05, .14, .24][depth];
        while (offset < cx + unit) {
          const w = Math.round(unit * (.68 + random() * .72));
          const x = Math.round(cx + sign * offset - (sign === 1 ? 0 : w));
          const rise = Math.min(1, offset / cx) * (.55 + random() * .62);
          const y = horizon + radius * (depth * .42 - .22 - random() * .67) - rise * probes.offsetHeight * .77;
          rack(c, x, Math.round(y), w, depth);
          offset += w + Math.floor(random() * 5);
        }
      }
      if (depth === 0) glow(far, cx, horizon, width * .44, "#55fecd66");
    }
    const floor = far.createLinearGradient(0, horizon, 0, height);
    floor.addColorStop(0, "#123736");
    floor.addColorStop(1, "#03101a");
    far.fillStyle = floor;
    far.fillRect(0, horizon, width, height - horizon);
    far.strokeStyle = "#8fffc354";
    far.lineWidth = .8;
    for (let lane = -16; lane <= 16; lane++) {
      far.beginPath();
      far.moveTo(cx + lane * 1.6, horizon);
      far.lineTo(cx + width * lane * .035, height);
      far.stroke();
    }
    for (let row = 0; row < 24; row++) {
      far.fillStyle = "#a4ffd136";
      far.fillRect(0, horizon + (height - horizon) * (row / 24) ** 2, width, 1);
    }
    for (let i = 0; i < 1300; i++) {
      const depth = random() ** 2;
      const x = cx + (random() - .5) * width * (.33 + depth);
      far.fillStyle = i % 35 ? "#acffd01c" : "#f88a633d";
      far.fillRect(x, horizon + depth * (height - horizon), random() * 32, .7);
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const x = cx + sign * width * (.21 + .3 * random());
        const y = height * (.65 + .34 * random());
        near.beginPath();
        near.moveTo(x, y);
        near.bezierCurveTo(x, y + 90, cx + sign * radius * 1.1, horizon, cx + sign * width * .24, height);
        near.lineWidth = i % 3 ? 1 : 3;
        near.strokeStyle = i % 5 ? "#04101bb8" : "#82fdba55";
        near.stroke();
      }
    }
    glow(far, cx, horizon, radius * 1.6, "#a4ffcebb");
    skyline = far.canvas;
    foreground = near.canvas;
  }

  // Orthographic projection of the outside layers of a rotating tensor.
  function tensor(t, scroll, xCenter, yCenter, size) {
    const angle = .68 + t * .21 + pan * .55 + scroll;
    const a = Math.sin(angle), b = Math.cos(angle);
    const elevation = .41 + tilt * .22;
    const c = Math.cos(elevation), s = Math.sin(elevation);
    const r = size * .75;
    const slice = Math.sin(t * 1.35);
    glow(ctx, xCenter, yCenter, r * 2.1, "#4affaa59");
    ctx.save();
    ctx.translate(xCenter, yCenter);
    ctx.globalCompositeOperation = "lighter";
    for (const point of particles) {
      const { x, z, phase } = point;
      const wave = Math.max(0, 1 - Math.abs(point.y - slice) * 5);
      const spread = 1 + wave * .09 + scroll * phase * .2;
      const depth = (x * a + z * b) * spread;
      const px = (x * b - z * a) * r * spread;
      const py = (point.y * c * (1 + scroll * .65) - depth * s) * r;
      const light = .5 + .5 * Math.sin(phase * 86 + t * 2.5);
      const size = Math.max(1, r * (.018 + point.edge * .015 + .03 * light + .021 * wave));
      ctx.globalAlpha = Math.min(1, .15 + .38 * light + .35 * wave + .25 * point.edge - depth * .12);
      ctx.fillStyle = point.edge || wave > .5 ? "#caffd2" : "#43ef8c";
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    }
    ctx.restore();
  }

  function traceMarker(shift, lift) {
    const mobile = width <= 760;
    markers.forEach(function (marker, i) {
      const depth = i % 2 === 0 ? .6 : 1.35;
      const dx = mobile || motion.matches ? 0 : shift * depth;
      const dy = mobile || motion.matches ? 0 : lift * depth + Math.sin(time * .7 + i * 2) * 4;
      marker.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    });
    const marker = probes.querySelector(".probe[open]") || probes.querySelector(".probe:hover");
    if (!marker || motion.matches) return;
    const box = marker.getBoundingClientRect();
    const fromLeft = box.left < cx;
    const x = fromLeft ? box.right : box.left;
    const y = box.top + box.height / 2 - canvas.getBoundingClientRect().top;
    const end = cx + (fromLeft ? -radius : radius);
    ctx.save();
    ctx.strokeStyle = getComputedStyle(marker).color;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 6]);
    ctx.lineDashOffset = -time * 32;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo((x + end) / 2, y);
    ctx.lineTo(end, cy);
    ctx.stroke();
    ctx.restore();
  }

  function city(flight) {
    const shift = -pan * 18;
    const lift = tilt * 8;
    const zoom = 1 + flight ** 2 * 1.9;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-cx, -cy);
    ctx.drawImage(skyline, -20 + shift, -12 + lift, width + 40, height + 24);
    ctx.save();
    ctx.translate(shift, lift);
    glow(ctx, cx, cy, radius * 1.85, "#04101ad6");
    glow(ctx, cx, cy, radius * 1.44, "#26e9972e");
    ctx.save();
    ctx.translate(cx, horizon + (height - horizon) * .16);
    ctx.scale(1, .26);
    glow(ctx, 0, 0, radius * 1.5, "#56ffb988");
    ctx.restore();
    for (let i = 0; i < 130; i++) {
      const phase = (i * .389 + time * (.04 + i % 4 * .016)) % 1;
      const x = cx + Math.sin(28 * i) * radius * 1.5 * (1 - phase * .45);
      ctx.fillStyle = i % 5 === 0 ? "#d9ffdbbb" : "#74ffd47a";
      ctx.fillRect(x, horizon - phase * radius * 4, i % 3 + 1, i % 6 === 0 ? 11 : 2);
    }
    for (let lane = -10; lane <= 10; lane++) {
      const travel = ((time * .36 + .32 * lane + 5) % 1) ** 2;
      const x = cx + lane * (1.6 + (width * .035 - 1.6) * travel);
      const y = horizon + (height - horizon) * travel;
      ctx.strokeStyle = lane % 5 ? "#81ffaca8" : coral;
      ctx.lineWidth = 1 + 2 * travel;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lane * width * .002 * travel, y + (height - horizon) * .06 * travel);
      ctx.stroke();
    }
    ctx.restore();
    ctx.drawImage(foreground, -40 + shift * 2, -20 + lift * .32, width + 80, height + 40);
    for (const light of lights) {
      const pulse = Math.sin(time * 2 + light.phase * 9);
      if (pulse < .2) continue;
      const pad = light.near ? 40 : 20;
      const x = light.x + pad * (light.x / cx - 1) + (light.near ? 2 : 1) * shift;
      const y = light.y + (light.near ? 20 : 12) * (2 * light.y / height - 1) + (light.near ? .32 : 1) * lift;
      ctx.globalAlpha = pulse * .85;
      ctx.fillStyle = light.color;
      ctx.fillRect(x, y, light.size - 1, light.size - 1);
    }
    ctx.restore();
    if (flight < .35) {
      traceMarker(shift, lift);
      ctx.save();
      ctx.fillStyle = mint;
      for (const point of trail) {
        ctx.globalAlpha = Math.max(0, .8 - (time - point.time) * 3);
        ctx.fillRect(point.x, point.y, 3, 3);
      }
      ctx.restore();
    }
  }

  function instrument(x, y, r, chapter, flight) {
    ctx.save();
    ctx.translate(x, y);
    const ring = r * 1.6;
    ctx.strokeStyle = "#9effcc42";
    ctx.lineWidth = .7;
    ctx.beginPath();
    ctx.arc(0, 0, ring, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * .036 + chapter * .6);
    ctx.beginPath();
    for (let i = 0; i < 180; i++) {
      const angle = Math.PI * i / 90;
      const outer = ring + (i % 15 ? 4 : 12);
      ctx.moveTo(Math.cos(angle) * (ring + 1), Math.sin(angle) * (ring + 1));
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    }
    ctx.stroke();
    ctx.strokeStyle = "#91ffbeab";
    ctx.beginPath();
    ctx.arc(0, 0, ring + 1, 1.94, 2.26);
    ctx.stroke();
    ctx.restore();
    if (flight < .95 || width <= 760) return;
    const label = ["synthesize(50_000)", "Qwen3 / 0.6B", "human  ×  judge", "Copilot / 3M+"][Math.min(3, Math.floor(chapter))];
    ctx.fillStyle = "#a9ffd3cc";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y + ring + 36);
  }

  function draw() {
    if (!skyline) return;
    const distance = trace.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    const flight = pinned.matches ? Math.max(0, Math.min(1, 1 - distance / hero.offsetHeight)) : 0;
    const chapter = Number(trace.style.getPropertyValue("--trace")) * 4;
    const move = flight * flight * (3 - 2 * flight);
    const mobile = width <= 760;
    const x = cx + move * (mobile ? 0 : width * .244) - pan * 12;
    const y = cy + move * ((mobile ? space / 2 : height * .44) - cy) + tilt * 7 + Math.sin(time * .95) * 5;
    const target = mobile ? Math.min(width * .24, space * .245) : Math.min(width * .126, height * .19);
    const size = radius + (target - radius) * move;
    ctx.fillStyle = "#051319";
    ctx.fillRect(0, 0, width, height);
    if (flight < .82) {
      city(flight);
      ctx.fillStyle = `rgba(5,19,25,${Math.min(1, flight / .82)})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (flight > .1) {
      ctx.globalAlpha = move;
      glow(ctx, x, y, size * 2.25, "#1b8e6740");
      ctx.fillStyle = "#8affbb44";
      for (let u = x % 27; u < width; u += 27) {
        for (let v = y % 27; v < height; v += 27) ctx.fillRect(u, v, 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    instrument(x, y, size, chapter, flight);
    if (program) drawField(x, y, size, flight, chapter);
    else tensor(time, flight + chapter * .25, x, y, size);
  }

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    scale = Math.min(devicePixelRatio, 1.5, 2000 / width, 1600 / height, economical ? 1 : 1.5);
    canvas.width = field.width = Math.round(width * scale);
    canvas.height = field.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    cx = width / 2;
    cy = probes.offsetTop + probes.offsetHeight * (width <= 760 ? .46 : .35);
    radius = Math.min(width * (width <= 760 ? .225 : .137), probes.offsetHeight * .43);
    space = Math.max(105, trace.querySelector(".statement__frame").offsetTop);
    horizon = Math.min(height * .93, cy + 1.23 * radius);
    seed = 116;
    lights.length = 0;
    buildCity();
    draw();
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < (width <= 760 ? 32 : 22)) return;
    slowFrames = now - last > 57 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (!economical && slowFrames >= 10) {
      economical = true;
      if (scale > 1) resize();
    }
    time += Math.min(.1, (now - last) / 1000);
    last = now;
    pan += (pointer.x - pan) * .09;
    tilt += (pointer.y - tilt) * .09;
    draw();
  }

  function sync() {
    cancelAnimationFrame(frame);
    if (visible && !motion.matches && !document.hidden) frame = requestAnimationFrame(animate);
    else if (motion.matches) {
      pan = tilt = 0;
      trail.length = 0;
      draw();
    }
  }

  seed = 61;
  for (let x = -8; x <= 8; x++) {
    for (let y = -8; y <= 8; y++) {
      for (let z = -8; z <= 8; z++) {
        const faces = Number(Math.abs(x) === 8) + Number(Math.abs(y) === 8) + Number(Math.abs(z) === 8);
        if (faces === 0 || (faces === 1 && random() < .28)) continue;
        particles.push({ x: x / 8, y: y / 8, z: z / 8, edge: Number(faces > 1), phase: random() });
      }
    }
  }
  hero.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch" || motion.matches) return;
    pointer.x = event.clientX / cx - 1;
    pointer.y = (event.clientY - hero.getBoundingClientRect().top) / height * 2 - 1;
    trail.push({ x: event.clientX, y: event.clientY - viewport.getBoundingClientRect().top, time });
    if (trail.length > 18) trail.shift();
    coordinates.textContent = `X: ${String(Math.round(event.clientX)).padStart(4,"0")} · Y: ${String(Math.round(event.clientY)).padStart(4,"0")}`;
  });
  hero.addEventListener("click", function (event) {
    if (!event.target.closest("a, button, details")) burstTime = time;
  });
  markers.forEach(function (marker) {
    marker.addEventListener("toggle", function () {
      if (marker.open) burstTime = time;
    });
  });
  hero.addEventListener("pointerleave", function () { pointer.x = pointer.y = 0; trail.length = 0; });
  if ("ResizeObserver" in window) {
    const sizes = new ResizeObserver(resize);
    sizes.observe(probes);
    sizes.observe(hero);
    sizes.observe(viewport);
    sizes.observe(trace.querySelector(".statement__frame"));
  } else {
    resize();
    window.addEventListener("resize", resize);
  }
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (changes) {
      visible = changes[changes.length - 1].isIntersecting;
      sync();
    }).observe(viewport);
  } else {
    visible = true;
    sync();
  }
})();
