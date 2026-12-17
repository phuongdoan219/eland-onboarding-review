(() => {
  'use strict';

  const journey = window.ELandJourney;
  const storageKey = 'eland:learning:v1';
  const skills = [
    ['listening', 'Nghe'], ['speaking', 'Nói'], ['vocabulary', 'Từ vựng'], ['grammar', 'Ngữ pháp']
  ];
  const assumptions = [
    'Chỉ nộp lại câu nào thì điểm gần nhất của câu đó mới thay đổi. Lần nộp hợp lệ đầu tiên luôn được giữ.',
    'Ví dụ gộp nhiều bài là tỷ lệ của toàn hành trình. Radar tính riêng từng kỹ năng.',
    'Ôn câu sai: +10 EP mỗi câu sửa đúng và +25 EP một lần khi có ít nhất một câu sửa đúng. Nếu vẫn sai hết, cộng 0 EP.',
    'Giữ mốc 85 EP cho mức trên 75% và dưới 100%. Với điểm lẻ, các mốc chuyển ngay sau 25%, 50% và 75%.',
    'Chỉ cộng EP học mới khi đi đến cuối bài và đã nộp đủ câu có thể chấm. Thoát giữa chừng vẫn giữ kết quả các câu đã nộp cho Hồ sơ.'
  ];

  function read() {
    try { return JSON.parse(journey.read(storageKey)) || {}; } catch { return {}; }
  }

  function lessonId({ map, unit, lesson }) {
    return [map, unit, lesson].join(':');
  }

  function history(fields) {
    return read()[lessonId(fields)] || { questions: {}, runs: {} };
  }

  function canReview(fields) {
    const lesson = history(fields);
    return Object.values(lesson.runs).some(run => run.mode === 'new') &&
      Object.values(lesson.questions).some(question => question.latest < question.max);
  }

  function update(fields, change) {
    const write = () => {
      const ledger = read(), id = lessonId(fields);
      const lesson = ledger[id] || { questions: {}, runs: {} };
      const result = change(lesson);
      ledger[id] = lesson;
      journey.write(storageKey, JSON.stringify(ledger));
      return result;
    };
    return navigator.locks ? navigator.locks.request(storageKey, write) : Promise.resolve(write());
  }

  function submit(fields, id, skill, max, ratio) {
    if (!skills.some(([key]) => key === skill) || !(max > 0) || !(ratio >= 0 && ratio <= 1)) return;
    return update(fields, ({ questions }) => {
      const points = max * ratio;
      questions[id] = { skill, max, first: questions[id]?.first ?? points, latest: points };
    });
  }

  function newEP(percent) {
    if (percent >= 100) return 100;
    if (percent > 75) return 85;
    if (percent > 50) return 75;
    if (percent > 25) return 50;
    return 25;
  }

  function finish(fields, run, questions, answers) {
    const ids = run.targets.length ? run.targets : Object.keys(questions);
    if (!ids.length || !ids.every(id => Object.hasOwn(answers, id))) return Promise.resolve(0);
    return update(fields, ({ runs }) => {
      if (Object.hasOwn(runs, run.id)) return runs[run.id].ep;
      const totals = ids.reduce(({ earned, max }, id) => ({
        earned: earned + questions[id].raw * answers[id], max: max + questions[id].raw
      }), { earned: 0, max: 0 });
      const perfect = ids.every(id => answers[id] === 1);
      const learned = Object.values(runs).some(entry => entry.mode === 'new');
      let ep = 0, mode = 'full';
      if (run.targets.length) {
        mode = 'correction';
        const corrected = ids.filter(id => answers[id] === 1).length;
        if (learned && corrected) ep = corrected * 10 + 25;
      } else if (!learned) {
        mode = 'new';
        ep = newEP(perfect ? 100 : Math.min(99.999, totals.earned / totals.max * 100));
      } else if (run.mastered && perfect) {
        ep = 50;
      }
      runs[run.id] = { mode, ep };
      return ep;
    });
  }

  function summarize(records) {
    const bySkill = Object.fromEntries(skills.map(([id]) => [id, { max: 0, first: 0, latest: 0 }]));
    for (const answer of records) {
      const total = bySkill[answer.skill];
      if (!total) continue;
      total.max += answer.max;
      total.first += answer.first;
      total.latest += answer.latest;
    }
    return bySkill;
  }

  function summary() {
    const lessons = Object.values(read());
    const records = lessons.flatMap(lesson => Object.values(lesson.questions));
    const ep = lessons.reduce((total, lesson) => total + Object.values(lesson.runs)
      .reduce((sum, run) => sum + run.ep, 0), 0);
    return { ep, bySkill: summarize(records) };
  }

  window.ELandLearning = { assumptions, skills, history, canReview, submit, finish, newEP, summarize, summary, storageKey };
})();
