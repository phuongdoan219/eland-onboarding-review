(() => {
  'use strict';

  const pins = document.querySelector('#pins[data-unit-theme]');
  const stage = document.querySelector('#stage');
  const world = document.querySelector('#world');
  if (!pins || !stage || !world) return;

  let pendingFrame = 0;
  let hoveredPin = null;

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

  function placeCaptions() {
    pendingFrame = 0;
    if (pins.hidden) return;

    const frame = stage.getBoundingClientRect();
    const visiblePins = Array.from(pins.querySelectorAll('.pin:not([hidden])'));
    const iconBounds = visiblePins.map(pin => ({
      pin,
      bounds: pin.querySelector('.unit-object')?.getBoundingClientRect() || pin.getBoundingClientRect()
    }));
    const candidates = visiblePins
      .map(pin => ({ pin, caption: pin.querySelector('.unit-caption') }))
      .filter(({ caption }) => caption)
      .map(item => ({ ...item, bounds: item.caption.getBoundingClientRect() }))
      .sort((a, b) => priority(a.pin) - priority(b.pin));

    const accepted = [];
    for (const { pin, caption, bounds } of candidates) {
      const clipped = bounds.left < frame.left + 3 || bounds.right > frame.right - 3 ||
        bounds.top < frame.top || bounds.bottom > frame.bottom - 3;
      const covered = accepted.some(other => intersects(bounds, other)) ||
        iconBounds.some(icon => icon.pin !== pin && intersects(bounds, icon.bounds));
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
