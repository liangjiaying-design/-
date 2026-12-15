function setupFilters() {
  const filters = [...document.querySelectorAll("[data-filter]")];
  if (!filters.length) return;

  const sections = [...document.querySelectorAll("[data-project-section]")];
  const impact = document.querySelector("#impact");
  const status = document.querySelector("#filter-status");
  const validFilters = new Set(filters.map(button => button.dataset.filter));

  function update(category) {
    const selected = validFilters.has(category) ? category : "all";
    let visible = 0;
    filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === selected)));
    sections.forEach(section => {
      section.hidden = selected !== "all" && section.dataset.projectSection !== selected;
      if (!section.hidden) visible += section.querySelectorAll(".project-card").length;
    });
    impact.hidden = selected !== "all" && selected !== "regional";
    status.textContent = "显示 " + visible + " 个项目";
  }

  function sync() {
    const url = new URL(window.location.href);
    const requested = url.searchParams.get("category");
    update(requested);
    const anchor = document.getElementById(url.hash.slice(1));
    if (anchor?.hidden) {
      url.searchParams.delete("category");
      window.history.replaceState(null, "", url);
      update("all");
      requestAnimationFrame(() => anchor.scrollIntoView());
    }
  }

  filters.forEach(button => button.addEventListener("click", () => {
    const category = button.dataset.filter;
    const url = new URL(window.location.href);
    if (category === "all") url.searchParams.delete("category");
    else url.searchParams.set("category", category);
    if (button.getAttribute("aria-pressed") === "true") return;
    update(category);
    animateSelection(sections.filter(section => !section.hidden));
    if (document.getElementById(url.hash.slice(1))?.hidden) url.hash = "work";
    window.history.replaceState(null, "", url);
  }));

  window.addEventListener("popstate", sync);
  window.addEventListener("hashchange", sync);
  sync();
}

function setupGallery() {
  const dialog = document.querySelector("#lightbox");
  if (!dialog) return;

  const images = [...document.querySelectorAll("[data-gallery-src]")];
  const picture = dialog.querySelector("img");
  const media = dialog.querySelector(".lightbox-media");
  const original = dialog.querySelector("[data-original]");
  const caption = dialog.querySelector(".lightbox-title");
  const note = dialog.querySelector(".lightbox-note");
  const status = dialog.querySelector(".lightbox-status");
  const close = dialog.querySelector("[data-close]");
  let selected = 0;
  let opener;
  let touchStart = null;

  function show(index) {
    if(dialog.open && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      picture.animate([{opacity:.4,translate:(index>selected?14:-14)+'px 0'},{opacity:1,translate:'none'}],
        {duration:260,easing:'cubic-bezier(.22,.75,.25,1)'});
    }
    selected = (index + images.length) % images.length;
    const item = images[selected];
    picture.src = item.dataset.gallerySrc;
    picture.alt = item.querySelector("img").alt;
    original.href = item.dataset.gallerySrc;
    media.classList.toggle("long-image", item.dataset.long === "true");
    media.scrollTop = 0;
    caption.textContent = item.dataset.caption;
    note.textContent = item.dataset.note;
    status.textContent = (selected + 1) + " / " + images.length;
  }

  images.forEach((button, index) => button.addEventListener("click", () => {
    opener = button;
    show(index);
    dialog.showModal();
    close.focus();
  }));

  dialog.querySelector("[data-prev]").addEventListener("click", () => show(selected - 1));
  dialog.querySelector("[data-next]").addEventListener("click", () => show(selected + 1));
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      show(selected + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      dialog.close();
    }
  });
  picture.addEventListener("touchstart", event => {
    touchStart = event.changedTouches[0];
  }, { passive: true });
  picture.addEventListener("touchend", event => {
    if (!touchStart) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touchStart.clientX;
    const dy = end.clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(selected + (dx > 0 ? -1 : 1));
  }, { passive: true });
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function animateSelection(sections) {
  if (reducedMotion.matches) return;
  const cards = sections.flatMap(section => [...section.querySelectorAll(".project-card")]);
  cards.forEach((card, index) => {
    card.getAnimations().filter(animation => animation.id === "category-change").forEach(animation => animation.cancel());
    const animation = card.animate(
      [{ opacity: 0.38, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
      { duration: 230, delay: Math.min(index, 5) * 28, easing: "cubic-bezier(.22,.72,.26,1)", fill: "backwards" }
    );
    animation.id = "category-change";
  });
}

function setupCardPreviews() {
  document.querySelectorAll(".card-switch").forEach(controls => {
    const frames = [...controls.closest(".project-card").querySelectorAll(".card-frame")];
    const counter = controls.querySelector("[data-card-position]");
    let current = 0;
    let transition;

    controls.addEventListener("click", event => {
      const button = event.target.closest("[data-card-step]");
      if (!button) return;

      const direction = Number(button.dataset.cardStep);
      transition?.cancel();
      frames[current].hidden = true;
      current = (current + direction + frames.length) % frames.length;
      const frame = frames[current];
      frame.hidden = false;
      counter.textContent = (current + 1) + " / " + frames.length;
      if (!reducedMotion.matches) {
        transition = frame.animate(
          [{ opacity: 0.5, transform: `translateX(${direction * 12}px)` }, { opacity: 1, transform: "none" }],
          { duration: 230, easing: "cubic-bezier(.22,.72,.26,1)" }
        );
      }
    });
  });
}

function setupProjectRails() {
  document.querySelectorAll("[data-project-rail]").forEach(rail => {
    const controls = rail.parentElement.querySelector("[data-rail-controls]");
    const previous = controls.querySelector('[data-rail-step="-1"]');
    const next = controls.querySelector('[data-rail-step="1"]');
    const cards = [...rail.children];
    let drag;
    let skipClick = false;

    function stops() {
      const limit = rail.scrollWidth - rail.clientWidth;
      const first = cards[0].offsetLeft;
      return [...new Set([0, ...cards.map(card => Math.min(limit, card.offsetLeft - first)), limit])];
    }

    function updateControls() {
      previous.setAttribute("aria-disabled", String(rail.scrollLeft <= 2));
      next.setAttribute("aria-disabled", String(rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2));
    }

    function go(left) {
      if (left === undefined) return;
      rail.scrollTo({ left, behavior: reducedMotion.matches ? "instant" : "smooth" });
    }

    function step(direction) {
      const positions = stops();
      const current = rail.scrollLeft;
      go(direction > 0
        ? positions.find(position => position > current + 3)
        : positions.findLast(position => position < current - 3));
    }

    previous.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    rail.addEventListener("scroll", updateControls, { passive: true });
    new ResizeObserver(updateControls).observe(rail);

    rail.addEventListener("keydown", event => {
      if (event.target !== rail) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      }
    });

    rail.addEventListener("dragstart", event => event.preventDefault());
    rail.addEventListener("pointerdown", event => {
      skipClick = false;
      if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("button")) return;
      drag = { id: event.pointerId, x: event.clientX, left: rail.scrollLeft, moved: false };
    });
    rail.addEventListener("pointermove", event => {
      if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return;
      const distance = event.clientX - drag.x;
      if (!drag.moved && Math.abs(distance) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        rail.setPointerCapture(event.pointerId);
        rail.classList.add("is-dragging");
      }
      event.preventDefault();
      rail.scrollLeft = drag.left - distance;
    });

    function endDrag(event) {
      if (!drag || drag.id !== event.pointerId) return;
      if (drag.moved) {
        const current = rail.scrollLeft;
        const closest = stops().reduce((a, b) => Math.abs(b - current) < Math.abs(a - current) ? b : a);
        skipClick = true;
        rail.classList.remove("is-dragging");
        go(closest);
      }
      drag = undefined;
    }

    rail.addEventListener("pointerup", endDrag);
    rail.addEventListener("pointercancel", endDrag);
    rail.addEventListener("lostpointercapture", endDrag);
    rail.addEventListener("click", event => {
      if (!skipClick) return;
      skipClick = false;
      event.preventDefault();
      event.stopPropagation();
    }, true);
    controls.hidden = false;
    updateControls();
  });
}

setupFilters();
setupGallery();
setupCardPreviews();
setupProjectRails();

function setupHeroRibbon() {
  const canvas = document.querySelector(".ribbon-canvas");
  const context = canvas?.getContext("2d");
  const button = document.querySelector("[data-motion-toggle]");
  if (!context || !button) return;

  const segments = 112;
  const strips = 4;
  const points = Array.from({ length: segments + 1 }, (_, index) => {
    const angle = index * Math.PI * 2 / segments;
    return Array.from({ length: strips + 1 }, (_, band) => {
      const across = (band / strips - 0.5) * 0.82;
      const radius = 1 + across * Math.cos(angle / 2);
      return [radius * Math.cos(angle), radius * Math.sin(angle), across * Math.sin(angle / 2)];
    });
  });
  let width = 0;
  let height = 0;
  let inView = false;
  let paused = false;
  let frame = 0;
  let elapsed = 0;
  let lastTime = 0;

  function paint(time) {
    const tilt = 0.78 + 0.12 * Math.sin(time / 2600);
    const yaw = -0.30 + 0.20 * Math.sin(time / 3000);
    const roll = -0.44 + 0.15 * Math.sin(time / 3500);
    const [cosX, sinX, cosY, sinY, cosR, sinR] = [
      Math.cos(tilt), Math.sin(tilt), Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll)
    ];
    const unit = Math.min(width, height * 1.25) * (width<700?.45:.39);
    const world = points.map(row => row.map(([x, y, z]) => {
      const screenY = y * cosX - z * sinX;
      const depthX = y * sinX + z * cosX;
      const screenX = x * cosY + depthX * sinY;
      const depth = -x * sinY + depthX * cosY;
      const perspective = 1 / (1 - depth * 0.15);
      return [
        width * (width<700?.63:.73) + (screenX * cosR - screenY * sinR) * unit * perspective,
        height * (width<700?.66:.48) + (screenX * sinR + screenY * cosR) * unit * perspective,
        depth
      ];
    }));
    const surfaces = [];
    for (let step = 0; step < segments; step++) {
      for (let strip = 0; strip < strips; strip++) {
        const patch = [world[step][strip], world[step + 1][strip], world[step + 1][strip + 1], world[step][strip + 1]];
        const depth = patch.reduce((sum, point) => sum + point[2], 0) / 4;
        surfaces.push({ patch, depth, step, strip });
      }
    }
    surfaces.sort((first, second) => first.depth - second.depth);

    context.clearRect(0, 0, width, height);
    for (let i = 0; i < 24; i++) {
      const angle = i * 2.39996 + time / 44000;
      const space = (i * .61803399 + time / 23500) % 1;
      const radius = (0.22 + space * 0.27) * Math.min(width, height);
      const alpha = Math.sin(Math.PI * space) * 0.38;
      context.fillStyle = `rgba(63, 106, 189, ${alpha})`;
      context.beginPath();
      context.arc(width * .51 + Math.cos(angle) * radius, height * .46 + Math.sin(angle) * radius * .81, 0.65 + (i % 4) * .42, 0, Math.PI * 2);
      context.fill();
    }

    for (const {patch, depth, step, strip} of surfaces) {
      const wave = Math.sin(step / segments * Math.PI * 3 + time / 2350);
      const edge = strip === 0 || strip === strips - 1;
      const hue = 217 + wave * 22 + (strip - 1.5) * 7;
      const lightness = 67 + wave * 9 + depth * 13 + (edge ? 7 : 0);
      context.fillStyle = `hsla(${hue}, 77%, ${lightness}%, ${edge ? .85 : .92})`;
      context.beginPath();
      patch.forEach(([x,y], index) => index === 0 ? context.moveTo(x,y) : context.lineTo(x,y));
      context.closePath();
      context.strokeStyle = context.fillStyle;
      context.lineWidth = .8;
      context.stroke();
      context.fill();
      if (edge) {
        const start = strip === 0 ? patch[0] : patch[3];
        const end = strip === 0 ? patch[1] : patch[2];
        context.beginPath();
        context.moveTo(start[0], start[1]);
        context.lineTo(end[0], end[1]);
        context.lineWidth = 1.15;
        context.strokeStyle = `rgba(255,255,255,${.42 + (wave+1)*.15})`;
        context.stroke();
      }
    }
  }

  function tick(now) {
    if (lastTime && now - lastTime < 31) {
      frame = requestAnimationFrame(tick);
      return;
    }
    elapsed += lastTime ? Math.min(now - lastTime, 42) : 0;
    lastTime = now;
    paint(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    button.hidden = reducedMotion.matches;
    button.textContent = paused ? "播放动效" : "暂停动效";
    if (!reducedMotion.matches && !paused && inView && !document.hidden) frame = requestAnimationFrame(tick);
  }

  new ResizeObserver(() => {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    paint(elapsed);
    canvas.parentElement.classList.add("ribbon-ready");
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }).observe(canvas);
  button.addEventListener("click", () => { paused = !paused; sync(); });
  reducedMotion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
}

setupHeroRibbon();
