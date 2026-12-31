(function () {
  "use strict";

  const contact = document.getElementById("contact");
  const title = contact.querySelector("h2");
  const canvas = contact.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const ink = "#062019";
  const pointer = { x: -1000, y: -1000 };
  let width, height, gap, last = 0, frame, visible = false;
  const dots = [];

  // Sample the actual responsive headline, then hand it back to the DOM as
  // the last dots settle. No hardcoded glyphs or desktop-only coordinates.
  function prepare() {
    const rect = contact.getBoundingClientRect();
    width = contact.clientWidth;
    height = contact.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5, 2000 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    gap = width < 760 ? 2 : 3;
    dots.length = 0;
    const mask = document.createElement("canvas");
    const pen = mask.getContext("2d", { willReadFrequently: true });
    const font = getComputedStyle(title);
    for (const word of title.children) {
      const box = word.getBoundingClientRect();
      mask.width = Math.ceil(box.width);
      mask.height = Math.ceil(box.height);
      pen.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
      pen.letterSpacing = font.letterSpacing;
      pen.textBaseline = "middle";
      pen.fillText(word.textContent.toUpperCase(), 0, box.height / 2);
      const pixels = pen.getImageData(0, 0, mask.width, mask.height).data;
      for (let y = 0; y < mask.height; y += gap) {
        for (let x = 0; x < mask.width; x += gap) {
          if (pixels[4 * (y * mask.width + x) + 3] < 100) continue;
          dots.push({ x: box.left - rect.left + x, y: box.top - rect.top + y, seed: Math.random() });
        }
      }
    }
    draw(0);
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    const progress = Math.max(0, Math.min(1, (innerHeight - contact.getBoundingClientRect().top) / Math.min(height, innerHeight * .76)));
    const still = motion.matches;
    const settle = still ? 0 : (1 - progress) ** 2;
    const phase = still ? 0 : time / 1600;
    const rows = 26, columns = 54;
    const previous = [];
    ctx.lineWidth = .85;
    for (let row = 0; row <= rows; row++) {
      const depth = (row / rows) ** 2;
      ctx.strokeStyle = `rgba(6,32,25,${.035 + depth * .39})`;
      ctx.beginPath();
      for (let col = 0; col <= columns; col++) {
        const x = width * (.5 + (col / columns - .5) * (1 + depth * 2.5));
        const wave = Math.sin(phase + col * .35 + row * .24) * Math.cos(col * .13 - phase);
        const y = height * (.66 + depth * .41 + .075 * wave);
        const distance = Math.hypot(x - pointer.x, y - pointer.y);
        const bend = still ? 0 : 84 * Math.exp(-(distance ** 2) / 28000);
        if (row) {
          ctx.lineTo(x, y - bend);
          ctx.lineTo(previous[col].x, previous[col].y);
        }
        ctx.moveTo(x, y - bend);
        previous[col] = { x, y: y - bend };
      }
      ctx.stroke();
    }
    const fade = still ? 1 : Math.min(1, Math.max(0, (progress - .78) / .22));
    title.style.opacity = fade;
    if (fade === 1) return;
    ctx.fillStyle = ink;
    ctx.globalAlpha = 1 - fade;
    for (const dot of dots) {
      const x = dot.x + Math.sin(dot.seed * 125 + phase) * width * settle;
      const y = dot.y + (dot.seed * height - dot.y) * settle;
      ctx.fillRect(x, y, gap, gap);
    }
    ctx.globalAlpha = 1;
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 33) return;
    last = now;
    draw(now);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    prepare();
    if (!motion.matches) frame = requestAnimationFrame(animate);
  }
  contact.addEventListener("pointermove", event => {
    const rect = contact.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  });
  contact.addEventListener("pointerleave", () => { pointer.x = pointer.y = -1000; });
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  document.fonts.ready.then(sync);
  if ("ResizeObserver" in window) new ResizeObserver(sync).observe(contact);
  else window.addEventListener("resize", sync);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(changes => {
      visible = changes[changes.length - 1].isIntersecting;
      sync();
    }).observe(contact);
  } else {
    visible = true;
    sync();
  }
})();
