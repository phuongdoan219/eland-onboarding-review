(() => {
  'use strict';

  const routes = {
    'pre-a1': { file: '06d-map-noi-cau-20-unit.html', grade: '1-3', label: 'Lớp 1–3', area: 'Học viện Ánh Sao' },
    a1: { file: '07-map-a1-rung-thi-tham-30-unit.html', grade: '4-5', label: 'Lớp 4–5', area: 'Rừng Thì Thầm' },
    'pre-a2': { file: '08-map-prea2-vuong-quoc-pha-le-20-unit.html', grade: '6-7', label: 'Lớp 6–7', area: 'Sa mạc Cát Đỏ' },
    a2: { file: '09-map-a2-thanh-pho-phieu-luu-30-unit.html', grade: '8-9', label: 'Lớp 8–9', area: 'Thành phố Trên Sóng' }
  };
  const zaloGroupUrl = 'https://zalo.me/g/qagjrkrb1elgzmmihsdf';
  const zaloJoinedKey = 'eland:zalo-joined';
  const copiedMessage = 'Đã sao chép link lộ trình của con. Ba mẹ dán vào tin nhắn Zalo để tối mở lại nhé.';

  function savedRouteUrl(map) {
    const url = new URL('/', location.href);
    url.search = new URLSearchParams({ map, grade: routes[map].grade, saved: '1' });
    return url;
  }

  function joinZalo(source, fields, map) {
    let copied = Promise.resolve(false);
    if (map) {
      try {
        copied = navigator.clipboard.writeText(savedRouteUrl(map).href).then(() => true, () => false);
      } catch {
        // Let the link open normally in browsers without clipboard access.
      }
    }
    write(zaloJoinedKey, '1');
    track('web_zalo_join_click', { ...fields, source });
    return copied;
  }

  const basicSkin = 'soi-mac-dinh';
  const rewardKey = 'eland:rewards:v1';
  const staticRoot = new URL('./', document.currentScript.src);
  const items = new Map();
  const itemsReady = fetch(new URL('data/item-library.json', staticRoot))
    .then(response => response.ok ? response.json() : [])
    .then(library => { for (const item of library) items.set(item.id, item); })
    .catch(() => {});
  const previewUnits = 3;
  const lessonTitles = ['Khám phá', 'Giải mã', 'Rèn luyện', 'Tỏa sáng'];

  function lessonKey(map, unit, lesson) {
    return 'eland:lesson:v1:' + map + ':' + unit + ':' + lesson;
  }

  function knownLesson(map, unit, lesson) {
    return Object.hasOwn(routes, map) && Number.isInteger(unit) && unit >= 1 && unit <= previewUnits &&
      Number.isInteger(lesson) && lesson >= 1 && lesson <= lessonTitles.length;
  }

  function learnedLessons(map, unit) {
    let count = 0;
    while (count < lessonTitles.length && read(lessonKey(map, unit, count + 1)) === '1') count++;
    return count;
  }

  function completedUnits(map, previous = 0) {
    let count = previous;
    while (count < previewUnits && learnedLessons(map, count + 1) === lessonTitles.length) count++;
    return count;
  }

  function completeLesson(map, unit, lesson) {
    if (knownLesson(map, unit, lesson)) write(lessonKey(map, unit, lesson), '1');
  }

  function isLessonComplete(map, unit, lesson) {
    return read(lessonKey(map, unit, lesson)) === '1';
  }

  function lessonStars(map, unit, lesson) {
    return Number(read(lessonKey(map, unit, lesson) + ':stars')) || 0;
  }

  function saveLessonStars(map, unit, lesson, stars) {
    write(lessonKey(map, unit, lesson) + ':stars', String(Math.max(stars, lessonStars(map, unit, lesson))));
  }

  function read(key) {
    for (const store of ['localStorage', 'sessionStorage']) {
      try {
        const value = window[store].getItem(key);
        if (value !== null) return value;
      } catch {
        // Embedded browsers may restrict storage.
      }
    }
    return null;
  }

  function write(key, value) {
    for (const store of ['localStorage', 'sessionStorage']) {
      try {
        window[store].setItem(key, value);
        return;
      } catch {
        // Keep state for this tab if only session storage is available.
      }
    }
  }

  function wardrobe() {
    try {
      const value = JSON.parse(read('eland:wardrobe'));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function rewardLedger() {
    try { return JSON.parse(read(rewardKey)) || {}; } catch { return {}; }
  }

  function inventory() {
    const counts = Object.fromEntries(wardrobe().map(id => [id, 1]));
    for (const reward of Object.values(rewardLedger())) {
      if (reward.claimed && reward.item) counts[reward.item] = (counts[reward.item] || 0) + 1;
    }
    return counts;
  }

  function hasBasicSkin() {
    return wardrobe().includes(basicSkin);
  }

  function claimBasicSkin() {
    const items = wardrobe();
    if (!items.includes(basicSkin)) write('eland:wardrobe', JSON.stringify([...items, basicSkin]));
    write('eland:skin', basicSkin);
  }

  function equippedSkin() {
    const id = read('eland:skin');
    if (id && inventory()[id] && items.get(id)?.loai === 'skin') return id;
    return hasBasicSkin() ? basicSkin : null;
  }

  function equipSkin(id) {
    if (!inventory()[id] || items.get(id)?.loai !== 'skin') return;
    write('eland:skin', id);
    window.dispatchEvent(new Event('eland:skin-change'));
  }

  const nakedPoses = { chao: '07', cho: '03', dung: '08', sai: '05', 'xong-bai': '08', thumb: '03' };
  const animationPoses = { '01': 'chao', '03': 'cho', '04': 'cho', '05': 'sai', '07': 'chao', '08': 'dung' };
  function mascot(tuThe) {
    const pose = animationPoses[tuThe] || tuThe;
    const id = equippedSkin();
    const asset = items.get(id)?.tu_the?.[pose];
    if (asset) {
      const large = devicePixelRatio > 1 || innerWidth > 700;
      return (large && pose !== 'thumb' ? asset.replace('.webp', '@2x.webp') : asset).replace(/^assets\//, '');
    }
    if (id === basicSkin) return 'soi-mac-dinh.webp';
    return 'eland-welcome-pose-' + (animationPoses[tuThe] ? tuThe : nakedPoses[pose] || '03') + '.webp';
  }

  function refreshMascots() {
    document.querySelectorAll('[data-journey-mascot]').forEach(image => {
      image.src = new URL('assets/' + mascot(image.dataset.journeyMascot), staticRoot).href;
    });
  }
  document.addEventListener('DOMContentLoaded', () => itemsReady.then(refreshMascots));
  window.addEventListener('eland:skin-change', refreshMascots);
  window.addEventListener('pageshow', refreshMascots);
  window.addEventListener('storage', event => {
    if (event.key === 'eland:skin' || event.key === rewardKey) refreshMascots();
  });

  function track(name, fields = {}) {
    window.gtag?.('event', name, fields);
    console.info('[track]', name, fields);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...fields });
  }

  window.ELandJourney = {
    routes, basicSkin, read, write, hasBasicSkin, claimBasicSkin, mascot, track,
    items, itemsReady, rewardKey, rewardLedger, inventory, equippedSkin, equipSkin,
    knownLesson, learnedLessons, completedUnits, completeLesson, isLessonComplete, lessonTitles, lessonStars, saveLessonStars,
    zaloGroupUrl, zaloJoinedKey, copiedMessage, savedRouteUrl, joinZalo
  };
})();
