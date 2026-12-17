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

  function hasBasicSkin() {
    return wardrobe().includes(basicSkin);
  }

  function claimBasicSkin() {
    const items = wardrobe();
    if (!items.includes(basicSkin)) write('eland:wardrobe', JSON.stringify([...items, basicSkin]));
    write('eland:skin', basicSkin);
  }

  // Bộ tư thế của trang phục (REQ-030): assets/skins/<mã>/<tư thế>@2x.webp
  const skinPoses = ['chao', 'cho', 'dung', 'sai', 'xong-bai', 'thumb'];
  const welcomeToSkinPose = { '01': 'chao', '03': 'chao', '04': 'cho', '05': 'cho', '07': 'chao' };
  function mascot(pose) {
    if (!hasBasicSkin()) return /^\d+$/.test(pose) ? 'eland-welcome-pose-' + pose + '.webp' : 'eland-welcome-pose-07.webp';
    const name = skinPoses.includes(pose) ? pose : (welcomeToSkinPose[pose] || 'chao');
    return 'skins/' + basicSkin + '/' + name + '@2x.webp';
  }

  function track(name, fields = {}) {
    window.gtag?.('event', name, fields);
    console.info('[track]', name, fields);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...fields });
  }

  window.ELandJourney = {
    routes, basicSkin, read, write, hasBasicSkin, claimBasicSkin, mascot, track,
    knownLesson, learnedLessons, completedUnits, completeLesson, lessonTitles,
    zaloGroupUrl, zaloJoinedKey, copiedMessage, savedRouteUrl, joinZalo
  };
})();
