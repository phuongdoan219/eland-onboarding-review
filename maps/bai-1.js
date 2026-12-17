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
  const fields = { role, grade: route.grade, map, unit: 1, lesson: 1 };
  const mapUrl = new URL('./' + route.file, location.href);
  mapUrl.search = new URLSearchParams({ flow: role ?? (flow === 'signup' ? 'signup' : 'survey'), resume: '1' });
  document.querySelector('.lesson-exit').href = mapUrl.href;
  document.querySelector('.lesson-kicker').textContent = route.area + ' · Unit 1';
  const gift = document.querySelector('.entry-gift-dialog');
  const start = document.querySelector('.lesson-started');
  const companion = document.querySelector('.lesson-companion');

  function begin() {
    companion.hidden = false;
    start.hidden = false;
    start.focus();
  }

  journey.write('eland:map-visited', '1');
  journey.track('web_lesson_start', fields);
  if (journey.hasBasicSkin()) {
    begin();
  } else {
    gift.showModal();
    journey.track('web_lesson_gift_view', fields);
    gift.addEventListener('cancel', event => {
      event.preventDefault();
      location.replace(mapUrl.href);
    });
    gift.querySelector('button').addEventListener('click', () => {
      if (!journey.hasBasicSkin()) {
        journey.claimBasicSkin();
        journey.track('web_lesson_gift_claim', { ...fields, item_id: journey.basicSkin });
      }
      gift.close();
      begin();
    });
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted && gift.open && journey.hasBasicSkin()) {
      gift.close();
      begin();
    }
  });
})();
