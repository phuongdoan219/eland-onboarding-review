(() => {
  'use strict';

  const journey = window.ELandJourney;
  const params = new URLSearchParams(location.search);
  const map = params.get('map');
  if (!Object.hasOwn(journey.routes, map)) {
    location.replace('../');
    return;
  }

  const route = journey.routes[map];
  const flow = params.get('flow');
  const role = ['parent', 'child'].includes(flow) ? flow : null;
  const unit = Number(params.get('unit') ?? 1);
  const lesson = Number(params.get('lesson') ?? 1);
  const testMode = map === 'pre-a1' && params.get('kiemthu') === '1';
  const fields = { role, grade: route.grade, map, unit, lesson };
  const mapUrl = new URL('./' + route.file, location.href);
  mapUrl.search = new URLSearchParams({ flow: role ?? (flow === 'signup' ? 'signup' : 'survey'), resume: '1' });
  if (params.get('zalo_test') === '1') mapUrl.searchParams.set('zalo_test', '1');
  document.querySelector('.lesson-exit').href = mapUrl.href;
  document.querySelector('.lesson-kicker').textContent = route.area + ' · Unit ' + unit;
  const gift = document.querySelector('.lesson-gift');
  const stage = gift.querySelector('[data-gift-stage]');
  const box = gift.querySelector('.gift-box-trigger');
  const openButton = gift.querySelector('.gift-open');
  const claimButton = gift.querySelector('.gift-claim');
  const outfit = gift.querySelector('.gift-outfit');
  const start = document.querySelector('.lesson-started');
  const companion = document.querySelector('.lesson-companion');
  const lessonArea = document.querySelector('.lesson-area');
  const fallback = document.querySelector('.lesson-fallback');
  fallback.querySelector('a').href = mapUrl.href;

  function showFallback() {
    fallback.hidden = false;
    lessonArea.hidden = false;
    start.focus();
  }

  async function begin() {
    await journey.itemsReady;
    companion.src = '../assets/' + journey.mascot('cho');
    companion.hidden = false;
    const sample = testMode && unit > 3
      ? (await import('./academy-samples.js')).academySamples.find(item => item.unit === unit && item.lesson === lesson)
      : undefined;
    if (journey.knownLesson(map, unit, lesson) || sample) {
      lessonArea.hidden = true;
      window.ELandLessonPlayer.mount({ journey, fields, mapUrl, showFallback, testMode, sample });
    } else {
      showFallback();
    }
  }

  function openGift() {
    if (stage.dataset.giftStage !== 'closed') return;
    stage.dataset.giftStage = 'open';
    stage.dataset.screen = 'gift_open';
    journey.track('web_lesson_gift_open', fields);
    gift.querySelector('.gift-closed-title').hidden = true;
    gift.querySelector('.gift-open-title').hidden = false;
    gift.querySelector('.gift-instruction').hidden = true;
    gift.querySelector('.gift-reveal').hidden = false;
    box.hidden = true;
    openButton.hidden = true;
    claimButton.hidden = false;
    claimButton.focus();
  }

  async function claimGift() {
    if (stage.dataset.giftStage !== 'open') return;
    stage.dataset.giftStage = 'claimed';
    claimButton.disabled = true;
    if (!journey.hasBasicSkin()) {
      journey.claimBasicSkin();
      journey.track('web_lesson_gift_claim', { ...fields, item_id: journey.basicSkin });
    }
    companion.hidden = false;

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const source = outfit.getBoundingClientRect();
      const target = companion.getBoundingClientRect();
      const dx = target.x + target.width / 2 - source.x - source.width / 2;
      const dy = target.y + target.height / 2 - source.y - source.height / 2;
      const animation = outfit.animate([
        { transform: 'translate(0, 0) scale(1)' },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + target.width / source.width + ')' }
      ], { duration: 440, easing: 'cubic-bezier(.24,.69,.3,1)', fill: 'forwards' });
      await animation.finished.catch(() => {});
    }
    gift.close();
    begin();
  }

  if (testMode) {
    begin();
    return;
  }
  journey.write('eland:map-visited', '1');
  journey.track('web_lesson_start', fields);
  if (journey.hasBasicSkin() || unit !== 1 || lesson !== 1) {
    begin();
  } else {
    gift.showModal();
    journey.track('web_lesson_gift_view', fields);
    gift.addEventListener('cancel', event => {
      event.preventDefault();
      location.replace(mapUrl.href);
    });
    box.addEventListener('click', openGift);
    openButton.addEventListener('click', openGift);
    claimButton.addEventListener('click', claimGift);
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && gift.open && journey.hasBasicSkin()) {
      gift.close();
      begin();
    }
  });
})();
