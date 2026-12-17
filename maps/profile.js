(() => {
  'use strict';

  const journey = window.ELandJourney;
  const learning = window.ELandLearning;
  const nameKey = 'eland:profile-name';
  const people = [
    ['Minh Anh',1720],['Khánh Linh',1510],['Gia Huy',1480],['Bảo Ngọc',1325],['Hà My',1210],
    ['Tuấn Minh',1160],['Mai Chi',1050],['Phúc An',980],['Lan Anh',925],['Thảo Linh',855],
    ['Thiên Nam',790],['Bảo Trâm',725],['Minh Khang',675],['Quỳnh Nhi',610],['Đức Anh',550],
    ['An Nhiên',495],['Quốc Bảo',420],['Yến Nhi',345],['Thanh Tùng',275]
  ];
  const icons = {
    profile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/></svg>',
    ranking: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-5 1h10"/></svg>'
  };
  const tabs = { profile: 'Hồ sơ', ranking: 'Bảng xếp hạng' };
  const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
  const esc = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const displayName = () => journey.read(nameKey) || 'Học sinh ELand';
  const formatPercent = (value, max) => max ? number.format(value / max * 100) + '%' : 'Chưa đánh giá';
  const epLabel = ep => number.format(ep) + ' EP';

  function radar(bySkill) {
    const directions = [[0,-1],[1,0],[0,1],[-1,0]];
    function point(index, ratio) {
      return directions[index].map(axis => 100 + axis * 78 * ratio).join(',');
    }
    const layers = ['latest','first'].map(layer => {
      const points = learning.skills.flatMap(([id], index) => {
        const scores = bySkill[id];
        return scores.max ? [point(index, scores[layer] / scores.max)] : [];
      });
      const outline = points.length >= 3 ? 'polygon' : 'polyline';
      return `<g class="profile-line-${layer}"><${outline} points="${points.join(' ')}"/>
        ${points.map(position => {
          const [x,y] = position.split(',');
          return `<circle cx="${x}" cy="${y}" r="3"/>`;
        }).join('')}</g>`;
    });
    return `<figure class="profile-radar">
      <div class="profile-radar-layout">
        <svg viewBox="0 0 200 200" aria-hidden="true" class="profile-radar-chart">
          ${[.25,.5,.75,1].map(ratio=>`<polygon class="profile-grid-line" points="${directions.map((_,i)=>point(i,ratio)).join(' ')}"/>`).join('')}
          <path class="profile-grid-line" d="M100 22v156M22 100h156"/>
          ${layers.join('')}
        </svg>
        ${learning.skills.map(([id,label],index)=>{
          const score=bySkill[id];
          return `<div class="profile-axis profile-axis-${index}"><strong>${label}</strong>
            ${score.max?`<span><span class="profile-initial" aria-label="Ban đầu ${formatPercent(score.first,score.max)}">${formatPercent(score.first,score.max)}</span>
              <span class="profile-latest" aria-label="Sau ôn tập ${formatPercent(score.latest,score.max)}">${formatPercent(score.latest,score.max)}</span></span>`:'<span>Chưa đánh giá</span>'}
          </div>`;
        }).join('')}
      </div>
      <figcaption><span class="profile-initial">Ban đầu</span><span class="profile-latest">Sau ôn tập</span></figcaption>
    </figure>`;
  }

  function lessonCounts(current) {
    const groups = Object.entries(journey.routes).map(([map, route])=>{
      const units = [];
      for(let unit=1; journey.knownLesson(map,unit,1); unit++){
        units.push(journey.lessonTitles.filter((_,index)=>journey.isLessonComplete(map,unit,index+1)).length);
      }
      return { map, route, units, total: units.reduce((sum,count)=>sum+count,0) };
    });
    const total=groups.reduce((sum,group)=>sum+group.total,0);
    return `<section class="profile-card profile-lessons">
      <h3>Bài đã làm <strong data-lesson-total>${total}</strong></h3>
      ${groups.filter(group=>group.total || group.map===current).map(({route,units})=>`
        <p>${route.area}</p>
        <ul>${units.map((count,index)=>`<li><span>Unit ${index+1}</span><strong>${count}/4 bài</strong></li>`).join('')}</ul>
      `).join('')}</section>`;
  }

  function renderProfile(route, map, summary) {
    return `<div class="profile-identity">
      <img src="../assets/${journey.mascot('thumb')}" data-journey-mascot="thumb" alt="Avatar Sói">
      <div><form class="profile-name" data-profile-name>
        <label for="eland-profile-name">Tên hiển thị</label><div>
        <input id="eland-profile-name" name="name" value="${esc(displayName())}" maxlength="32" required>
        <button type="submit">Lưu</button></div><small role="status"></small>
      </form><p>${route.label} · ${route.area}</p></div>
      <div class="profile-ep"><strong>${number.format(summary.ep)}</strong><span>Điểm tích luỹ (EP)</span></div>
    </div>
    <div class="profile-overview">
      <section class="profile-card profile-skills"><h3>Kết quả 4 kỹ năng</h3>${radar(summary.bySkill)}</section>
      ${lessonCounts(map)}
    </div>`;
  }

  function renderRanking(ep) {
    const ranked = [...people.map(([name,score])=>({name,score})), { name: displayName(), score: ep, self: true }]
      .sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name,'vi'))
      .map((entry,index)=>({...entry,rank:index+1}));
    const top = ranked.slice(0,3);
    const pinned = ranked.find(entry=>entry.self && entry.rank>3);
    const member = entry => `<li class="${entry.self?'profile-rank-self':''}" data-rank="${entry.rank}">
      <span class="profile-rank-number">${entry.rank}</span><strong>${esc(entry.name)}${entry.self?' <small>(Bạn)</small>':''}</strong>
      <span>${epLabel(entry.score)}</span></li>`;
    return `<p class="profile-ranking-note">Xếp hạng theo EP trên toàn ELand. 19 người chơi là dữ liệu mẫu.</p>
      <ol class="profile-podium" aria-label="Top 3">${top.map(member).join('')}</ol>
      <ol class="profile-ranking-list" aria-label="Các hạng còn lại" start="4">${ranked.slice(3).filter(entry=>!entry.self).map(member).join('')}</ol>
      ${pinned?`<ol class="profile-pinned" aria-label="Hạng của bạn" start="${pinned.rank}">${member(pinned)}</ol>`:''}`;
  }

  function mount(tools, map) {
    const route = journey.routes[map];
    let dialog, current;
    for (const [tab, title] of Object.entries(tabs)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'profile-trigger';
      button.dataset.track = 'map_' + tab + '_open';
      button.setAttribute('aria-label', title);
      button.setAttribute('aria-haspopup','dialog');
      button.innerHTML = icons[tab];
      tools.append(button);
      button.addEventListener('click', () => open(tab));
    }

    function render() {
      const summary = learning.summary();
      dialog.innerHTML = `<form method="dialog"><button class="reward-close" aria-label="Đóng" autofocus>×</button></form>
        <h2 id="eland-progress-title">${tabs[current]}</h2>
        <div class="reward-tabs" role="group" aria-label="Màn tiến độ">${Object.entries(tabs).map(([tab,title])=>
          `<button type="button" data-profile-tab="${tab}" aria-pressed="${current===tab}">${title}</button>`).join('')}</div>
        <details class="profile-assumptions"><summary>Giả định chờ chốt</summary>
          <ul>${learning.assumptions.map(note=>`<li>${note}</li>`).join('')}</ul>
        </details>
        ${current==='profile'?renderProfile(route,map,summary):renderRanking(summary.ep)}`;
    }

    async function open(tab) {
      await journey.itemsReady;
      if (dialog?.open) return;
      current = tab;
      dialog = document.createElement('dialog');
      dialog.className = 'reward-dialog map-profile';
      dialog.setAttribute('aria-labelledby','eland-progress-title');
      dialog.dataset.screen = 'map_' + current;
      render();
      dialog.addEventListener('click', event => {
        const target = event.target.closest('[data-profile-tab]');
        if (!target || target.dataset.profileTab===current) return;
        current = target.dataset.profileTab;
        dialog.dataset.screen = 'map_' + current;
        render();
        dialog.querySelector('[data-profile-tab="'+current+'"]').focus();
        journey.track('web_map_'+current+'_view',{ map });
      });
      dialog.addEventListener('submit', event => {
        if (!event.target.matches('[data-profile-name]')) return;
        event.preventDefault();
        const name = String(new FormData(event.target).get('name')).trim();
        if (!name) return;
        journey.write(nameKey,name);
        event.target.querySelector('small').textContent = 'Đã lưu tên.';
      });
      dialog.addEventListener('close', () => dialog.remove(), { once: true });
      document.body.append(dialog);
      dialog.showModal();
      journey.track('web_map_'+current+'_view',{ map });
    }

    window.addEventListener('storage', event => {
      if (dialog?.open && [learning.storageKey,nameKey].includes(event.key)) render();
    });
    const view = new URLSearchParams(location.search).get('view');
    if (Object.hasOwn(tabs,view)) open(view);
  }

  window.ELandProfile = { mount };
})();
