(() => {
  'use strict';

  const pins = document.querySelector('#pins[data-unit-theme]');
  const stage = document.querySelector('#stage');
  const world = document.querySelector('#world');
  if (!pins || !stage || !world) return;

  let pendingFrame = 0;
  let hoveredPin = null;
  const forestCaptionMeasure = pins.dataset.unitTheme === 'a1'
    ? document.createElement('canvas').getContext('2d')
    : null;
  const balancedCaptions = new WeakMap();

  function compactForestCaption(caption) {
    if (document.fonts.status !== 'loaded' || balancedCaptions.get(caption) === innerWidth) return;
    balancedCaptions.set(caption, innerWidth);
    const text = caption.textContent.trim();
    const style = getComputedStyle(caption);
    forestCaptionMeasure.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const textWidth = Number.parseFloat(style.maxWidth) - Number.parseFloat(style.paddingLeft)
      - Number.parseFloat(style.paddingRight) - Number.parseFloat(style.borderLeftWidth)
      - Number.parseFloat(style.borderRightWidth);

    if (forestCaptionMeasure.measureText(text).width <= textWidth) {
      if (caption.querySelector('br')) caption.textContent = text;
      return;
    }

    const words = text.split(/\s+/);
    let best = null;
    let bestWidth = textWidth;
    for (let i = 1; i < words.length; i++) {
      const first = words.slice(0, i).join(' ');
      const second = words.slice(i).join(' ');
      const width = Math.max(forestCaptionMeasure.measureText(first).width,
        forestCaptionMeasure.measureText(second).width);
      if (width <= bestWidth) {
        best = [first, second];
        bestWidth = width;
      }
    }
    if (best) {
      caption.replaceChildren(best[0], document.createElement('br'), ' ' + best[1]);
    } else if (caption.querySelector('br')) {
      caption.textContent = text;
    }
  }

  function intersects(a, b) {
    const gap = 3;
    return a.left < b.right + gap && a.right + gap > b.left &&
      a.top < b.bottom + gap && a.bottom + gap > b.top;
  }

  function priority(pin) {
    if (pin === document.activeElement || pin === hoveredPin) return 0;
    if (pin.classList.contains('active')) return 1;
    if (pin.classList.contains('selected')) return 2;
    if (pin.classList.contains('done')) return 3;
    return 4;
  }

  function inside(bounds, frame, inset) {
    return bounds.left >= frame.left + inset && bounds.right <= frame.right - inset &&
      bounds.top >= frame.top + inset && bounds.bottom <= frame.bottom - inset;
  }

  function placeCaptions() {
    pendingFrame = 0;
    if (pins.hidden) return;

    const frame = stage.getBoundingClientRect();
    const visiblePins = Array.from(pins.querySelectorAll('.pin:not([hidden])'));
    const candidates = visiblePins
      .map(pin => ({ pin, caption: pin.querySelector('.unit-caption') }))
      .filter(({ caption }) => caption);
    if (forestCaptionMeasure) {
      for (const { caption } of candidates) compactForestCaption(caption);
    }
    const iconBounds = new Map(visiblePins.map(pin => [
      pin, pin.querySelector('.unit-object')?.getBoundingClientRect() || pin.getBoundingClientRect()
    ]));
    for (const item of candidates) item.bounds = item.caption.getBoundingClientRect();
    candidates.sort((a, b) => priority(a.pin) - priority(b.pin));

    const accepted = [];
    for (const { pin, caption, bounds } of candidates) {
      const clipped = !inside(bounds, frame, 3) || !inside(iconBounds.get(pin), frame, 0);
      const covered = accepted.some(other => intersects(bounds, other)) ||
        visiblePins.some(other => other !== pin && intersects(bounds, iconBounds.get(other)));
      const crowded = clipped || covered;
      if (caption.hasAttribute('data-crowded') !== crowded) {
        caption.toggleAttribute('data-crowded', crowded);
      }
      if (!crowded) accepted.push(bounds);
    }
  }

  function scheduleCaptions() {
    if (!pendingFrame) pendingFrame = requestAnimationFrame(placeCaptions);
  }

  // The map moves its stages and pins together. Run label placement once per frame.
  const changes = new MutationObserver(scheduleCaptions);
  changes.observe(world, { attributes: true, attributeFilter: ['style'] });
  changes.observe(pins, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
  pins.addEventListener('focusin', scheduleCaptions);
  pins.addEventListener('focusout', scheduleCaptions);
  pins.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    hoveredPin = event.target.closest('.pin');
    scheduleCaptions();
  });
  pins.addEventListener('pointerleave', () => {
    hoveredPin = null;
    scheduleCaptions();
  });
  window.addEventListener('resize', scheduleCaptions);
  document.fonts.ready.then(scheduleCaptions);
  scheduleCaptions();
})();
