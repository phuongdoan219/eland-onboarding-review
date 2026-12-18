const icons = {
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  help: '<path d="M8 14a6 6 0 1 1 8 0c-1 .7-1.2 2-1.2 3h-5.6c0-1-.2-2.3-1.2-3Zm2 6h4m-3 2h2"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  flag: '<path d="M5 21V4m0 2c4-3 8 3 14 0v8c-6 3-10-3-14 0"/>',
  play: '<path fill="currentColor" stroke="none" d="M8 5v14l11-7z"/>',
  sound: '<path d="M4 10v4h3l5 4V6l-5 4zm12-1a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  camera: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3m-3 0h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M4 6h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z M20 6h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-6z"/>',
  back: '<path d="M4 11a8 8 0 1 1 3 7m-3-11v5h5"/>',
  forward: '<path d="M20 11a8 8 0 1 0-3 7m3-11v5h-5"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 1l2 9 9 2-9 2-2 9-2-9-9-2 9-2z"/>'
};
export const icon = (name, attrs = '') => `<svg ${attrs} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const button = (label, name, attrs = '') => `<button type="button" class="minor" ${attrs}>${name ? icon(name) : ''}${label}</button>`;
const scroll = (html, attrs = '') => `<div class="fade-slot" ${attrs}><div class="content-scroll" tabindex="0">${html}</div></div>`;
const wave = '<div class="wave" aria-hidden="true">'+[6,10,9,16,11,14,8,13,17,11,9,12].map(h=>`<i style="--height:${h}px"></i>`).join('')+'</div>';

export function compactAudio(src, esc) {
  return `<div class="player study-sound">
    <audio preload="metadata" src="${esc(src)}" hidden></audio>
    <button type="button" class="play" data-play aria-label="Phát audio"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="study-play" d="M8 4v16l13-8z"/><path class="study-pause" d="M7 4h4v16H7zm6 0h4v16h-4z"/></svg></button>
    <input class="seek" type="range" min="0" max="100" value="0" aria-label="Vị trí phát" disabled>
    <span class="time" data-audio-time>0:00</span>
    <span class="skip" data-audio-skip hidden>
      <button type="button" data-seek="-5" aria-label="Lùi 5 giây">${icon('back')}5</button>
      <button type="button" data-seek="5" aria-label="Tiến 5 giây">${icon('forward')}5</button>
    </span>
    <span class="speeds"><button type="button" data-speed="1" aria-current="true">1×</button><button type="button" data-speed="0.75">0.75×</button></span>
    <small role="status"></small></div>`;
}

export function spokenSample() {
  return `<div class="player" aria-label="Trình đọc câu mẫu">
    <button type="button" class="play" data-speak aria-label="Nghe câu mẫu">${icon('play')}</button>
    <span class="seek" aria-hidden="true"></span>
    <span class="speeds"><button type="button" data-speech-rate="1" aria-current="true">1×</button>
    <button type="button" data-speech-rate="0.75">0.75×</button></span></div>`;
}

function lessonPoster(src, options, image, video, esc, transcript = false) {
  const attrs = transcript ? ' data-video' : '';
  if (!src) return '';
  const url = new URL(src, location.href);
  const id = url.hostname === 'youtu.be' ? url.pathname.slice(1)
    : ['youtube.com','www.youtube.com'].includes(url.hostname) ? url.searchParams.get('v') : null;
  if (!id || !/^[\w-]{11}$/.test(id)) return '<div class="poster"'+attrs+'>'+video(src,options,image)+'</div>';
  return `<div class="poster"${attrs}>
    <img src="${image?esc(image):'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'}" alt="">
    <button type="button" class="play" data-lesson-video data-video-url="${esc(src)}"
      data-video-start="${options?.start??''}" data-video-end="${options?.end??''}" aria-label="Phát video bài học">${icon('play')}</button>
    </div>`;
}

function questionHeading(title, eyebrow, tools, esc, copy) {
  return '<div class="head"><h1>'+esc(title)+'</h1>'+(tools&&!eyebrow?'<div class="tools">'+tools+'</div>':'')+'</div>'+(eyebrow?'<div class="question-row"><div><span class="eyebrow">'+eyebrow+'</span>'+(copy?'<strong class="question-copy">'+esc(copy)+'</strong>':'')+'</div>'+(tools?'<div class="tools">'+tools+'</div>':'')+'</div>':'');
}

function dubbingCues(questions, selected, esc) {
  const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });
  return questions.map((line, scene) => {
    const start = Number(line.media?.start) || 0;
    const end = Number(line.media?.end) || start;
    const parts = Array.from(sentences.segment(line.transcript || line.prompt || ''), part => part.segment.trim());
    const weights = parts.map(text => text.length+4);
    const duration = end-start;
    const total = weights.reduce((sum, weight) => sum+weight, 0);
    let elapsed = 0;
    return parts.map((text, i) => {
      // Lesson data gives clip boundaries. Divide that interval among its sentences.
      const cueStart = start+elapsed;
      elapsed += duration*weights[i]/total;
      const cueEnd = i===parts.length-1 ? end : start+elapsed;
      return `<p data-cue-start="${cueStart}" data-cue-end="${cueEnd}"${scene===selected&&i===0?' aria-current="true"':''}>${esc(text)}</p>`;
    }).join('');
  }).join('');
}

export function academyPrompt(ctx) {
  const { item, q, index, count, esc, picture, video, sound, bank, deck, pair, choice, typed, ordered,
    spoken, recording } = ctx;
  const t = item.type;
  const poster = (src, options, image, transcript) => lessonPoster(src, options, image||(src?.includes('ImURRdhZruM')?'../assets/academy/shadow.webp':src?.includes('i1SoJSZQ2ak')?'../assets/academy/story1.webp':src?.includes('6LZ-jnt4mJ4')?'../assets/academy/story2.webp':null), video, esc, transcript);
  const help = button('', 'help', 'data-help aria-label="Xem hướng dẫn"').replace('class="minor"', 'class="minor icon-only"');
  const review = q.media?.review ? button('Xem lại video','play','data-review aria-expanded="false"') : '';
  const tools = review+(item.instructions || q.hint || spoken || typed || t==='card_match' || ordered ? help : '');
  const number = item.questions?.length ? 'Câu '+(index+1)+'/'+count : '';
  const heading = (title, caption=number, actions=tools) => questionHeading(title, caption, actions,esc);
  const media = q.media ?? item.media;
  const transcript = q.transcript ?? item.transcript;
  const sample = media?.audio ? sound(media.audio) : typeof transcript==='string' ? spokenSample() : '';
  const numbered = sample.replace('>', '>'+(number?'<span class="player-counter">'+number+'</span>':''));
  const anchors = html => '<div class="anchors">'+html+'</div>';
  if (t==='video') {
    const lines = (item.transcript??[]).map(line=>line.time==null
      ? `<p${/^Scene /i.test(line.text)?' class="scene-start"':''}>${esc(line.text)}</p>`
      : `<button type="button" data-time="${Number(line.time)}">${esc(line.text)}</button>`).join('');
    const player = poster(item.media?.video,{},item.media?.poster,true);
    return heading(item.title==='Watch the Story'?'Xem câu chuyện':'Xem câu chuyện tiếp theo','','')+`<div class="storygrid">${player}${lines?
      '<aside class="transcript"><h2>Transcript</h2>'+scroll(lines)+'</aside>':''}</div>`;
  }
  if (t==='vocabulary_board') {
    const cards = item.cards??[];
    const words = cards.slice(index*5,index*5+5).map(card=>`<article class="word">
      ${picture(card.image,card.meaning||card.word)}<h2>${esc(card.word)}</h2>
      <small>${esc(card.phonetic)}</small><p><b>${esc(card.meaning)}</b></p><p>${esc(card.example)}</p>${sound(card.audio)}</article>`).join('');
    return heading('Bỏ túi những từ mới','','')+
      '<aside class="transcript vocabulary"><h2>Từ '+(index*5+1)+'–'+Math.min((index+1)*5,cards.length)+' / '+cards.length+'</h2>'+scroll('<div class="vocab">'+words+'</div>')+'</aside>'+`<div class="vocab-pages">${index?button('','left','data-vocab-prev aria-label="Nhóm trước"'):''} Nhóm ${index+1} / ${count} ${index+1<count?button('','right','data-vocab-next aria-label="Nhóm tiếp theo"'):''}</div>`;
  }
  if (t==='grammar_board'||t==='text_block') {
    const reading = (item.content??[]).map(line=>'<p class="body-copy">'+esc(line)+'</p>').join('')+
      (item.images??[]).map(image=>picture(image.src||image,image.alt||'Bảng ngữ pháp','grammar-image')).join('');
    const firstBoard=item.images?.[0]?.src?.includes('4e4e70d0-e38f-4e9a-b240-7ef429954d60');
    const parts=firstBoard?'<div class="grammar-mobile">'+picture('../assets/academy/grammar-title.webp','Hello, friends!')+'<div>'+['structure','use','examples','notes'].map((part,i)=>picture('../assets/academy/grammar-'+part+'.webp',['Cấu trúc','Cách dùng','Ví dụ','Lưu ý'][i])).join('')+'</div></div>':'';
    return heading('Khám phá cấu trúc câu','','')+scroll(firstBoard?'<div class="grammar-desktop">'+reading+'</div>'+parts:reading);
  }
  if (pair) {
    return heading('Lật thẻ tìm cặp từ và nghĩa','',tools)+
      anchors('<div class="tiles">'+deck.map(({card},i)=>`<button type="button" class="tile" data-pair="${i}" aria-label="Lật thẻ ${i+1}" aria-pressed="false">
        <span aria-hidden="true">${icon('star')}</span><span hidden>${picture(card.image)}${esc(card.text)}</span></button>`).join('')+'</div><span class="academy-count" data-pairs>0/'+item.pairs.length+' cặp</span>');
  }
  if (spoken) {
    const sampleButton = `<button type="button" class="play" ${q.media?.audio?'data-voice-sample':'data-speak'} aria-label="Nghe câu mẫu">${icon('play')}</button>`;
    const sampleAudio = q.media?.audio?`<audio class="voice-sample" src="${esc(q.media.audio)}" preload="none" hidden></audio>`:'';
    const recordActions = `<div class="shortcut" data-record-actions>
      ${button('Nghe lại','play','data-replay'+(recording?'':' disabled'))}${button('Thu lại','mic','data-rerecord'+(recording?'':' disabled'))}</div>`;
    const recordingStatus = `<div role="status" data-recording>${recording?sound(recording):''}</div>`;
    if (t==='dubbing') {
      const cues = dubbingCues(item.questions,index,esc);
      const preview = poster(item.media?.video,{start:q.media?.start,end:q.media?.end},item.media?.poster);
      return heading('Thu giọng của em khớp với lời thoại','',help)+`<div class="speaking shadow">
        <div class="shadow-video" data-studio-video="${esc(item.media?.video)}" data-clip-start="${Number(q.media?.start)||0}" data-clip-end="${Number(q.media?.end)||0}">
          <div class="studio-media">${preview}<div class="studio-countdown" data-studio-countdown role="status" hidden></div></div>
          <p class="studio-video-message" data-video-status role="status"></p>
          <div class="studio-scene-footer">
            <div class="bubble">${sampleButton}<div class="studio-script"><small>Lời thoại</small><div class="studio-transcript" tabindex="0" aria-label="Lời thoại theo cảnh">${cues}</div></div>${sampleAudio}</div>
            <div class="studio-camera" data-studio-camera>
              <video autoplay muted playsinline hidden aria-label="Hình xem trước từ camera của em"></video>
              <button type="button" data-camera-toggle>${icon('camera')}<span>Bật camera</span></button>
            </div>
            <p class="studio-camera-message" data-camera-message role="status"></p>
          </div>
        </div>
        <section class="rec studio" aria-label="Phòng thu lồng tiếng" data-take-state="${recording?'recorded':'ready'}">
          ${ctx.scenes()}
          <div class="studio-take">
            <div class="studio-header"><h2>Bản thu của em</h2><span class="studio-state" role="status" data-take-status>${recording?'Đã thu xong':'Sẵn sàng'}</span></div>
            <div class="studio-display">${wave}<span class="clock" data-clock aria-label="Thời gian thu âm">00:00</span></div>
          </div>
          <div class="studio-controls">
            <button type="button" class="studio-record" data-record>
              ${icon('mic','class="studio-start"')}${icon('stop','class="studio-stop"')}<span data-record-label>Bắt đầu thu</span>
            </button>
            ${recordActions}
          </div>
          ${recordingStatus}
        </section>
      </div>`;
    }
    const tabs = `<div class="chip-grid order" aria-label="Chọn câu">${item.questions.map((_,i)=>
      `<button type="button" class="chip" data-scene="${i}" aria-pressed="${i===index}">${i+1}</button>`).join('')}<small class="voice-score">Điểm mô phỏng</small></div>`;
    return heading('Nghe Mây nói, rồi đến lượt em!','',help)+`<div class="speaking repeat"><div class="voice">
      ${tabs}<div class="bubble">${sampleButton}<span class="example">${esc(q.prompt)}</span>${button('Từng từ','sound','data-voice-words')}${sampleAudio}</div>
      <div class="rec${recording?' recorded':''}">${wave}<div class="mic-row">
        <button type="button" class="mic" data-record aria-label="Bắt đầu nói">${icon('mic')}</button>
        <span class="clock" data-clock>00:00</span></div>
        <p class="rec-instruction">Bấm mic để bắt đầu nói</p>
        ${recordingStatus}${recordActions}</div></div></div>`;
  }
  if (!ctx.hasAnswer) return heading(item.title)+ '<p>Thiếu dữ liệu để kiểm tra bước này.</p>';
  const reviewHost = scroll('', 'data-review-video hidden');
  if (choice) {
    const cloud=item.layout==='cloud';
    const images=q.options.some(opt=>opt.image);
    const questionImage=q.media?.image;
    const prompt=q.prompt||(cloud?'Nghe rồi chọn tất cả các từ đúng':images?'Listen and choose the correct picture':'Listen and choose the correct word');
    const label=cloud?'chip':images?'answer picture':questionImage?'answer center':'answer';
    const cards=q.options.map((opt,i)=>`<div><button type="button" class="${label}" data-choice="${i}" aria-pressed="false"
      ${opt.text?'':'aria-label="Hình '+String.fromCharCode(65+i)+'"'}>${cloud||questionImage?'':'<span class="letter">'+String.fromCharCode(65+i)+'</span>'}
      ${picture(opt.image,'','answer-image')}${esc(opt.text)}</button>${sound(opt.audio)}</div>`).join('');
    return (cloud||questionImage?heading(cloud?'Nghe và chọn tất cả từ đúng':'Nghe, nhìn hình và chọn đáp án','',tools):questionHeading(t==='multiple_choice'?'Đọc và chọn đáp án đúng':images?'Nghe và chọn hình đúng':'Nghe và chọn từ đúng',number,tools,esc,prompt))+reviewHost+(questionImage?'<div class="illustrated">'+picture(questionImage,'Hình minh họa','illustration')+'<div class="illustrated-controls">':'')+sample+
      anchors(`<div role="group" aria-label="Chọn đáp án" class="${cloud?'chip-grid':'choices '+(images?'pictures':questionImage?'':'stack')}">${cards}</div>
      ${cloud?'<span class="eyebrow" data-selection-count>Đã chọn 0 từ</span>':''}`)+(questionImage?'</div></div>':'');
  }
  if (typed) {
    if(t==='listen_fill_blank'){
      let blank=0;
      const sentence=q.words.map((word,i)=>q.blankIndices.includes(i)
        ? `<input class="put" data-answer aria-label="Ô trống ${++blank}" autocomplete="off" spellcheck="false" placeholder="___">`
        : '<span>'+esc(word)+'</span>').join(' ');
      return heading(item.title==='Listen & Complete'?'Nghe và hoàn thành câu':'Nghe và điền từ còn thiếu','',help)+numbered+anchors('<div class="sentence">'+sentence+'</div>');
    }
    const dict=t==='listen_write';
    const shortcuts=dict?'<div class="dictation"><div class="modes">'+button('Cơ bản','book','data-dict-mode="basic" aria-pressed="true"')+
      button('Nâng cao','bolt','data-dict-mode="advanced" aria-pressed="false"')+'</div><div class="shortcut">'+
      button('Nghe','sound','data-audio-shortcut="1"')+button('Nghe chậm','clock','data-audio-shortcut=".75"')+'</div></div>':'';
    const prompt=dict?'Nghe rồi viết lại câu em nghe được':'Nghe rồi tìm và sửa từ sai';
    return heading(prompt,'',help)+shortcuts+numbered+anchors(
      (dict?'':`<div class="sentence">${esc(q.prompt)}</div>`)+
      `<label class="field">${dict?'':'Nhập từ/cụm đúng'}<input class="put" data-answer autocomplete="off" spellcheck="false"
        aria-label="${dict?'Câu em nghe được':'Nhập từ/cụm đúng'}" placeholder="${dict?'Gõ câu em nghe được…':''}"></label>
      ${dict?'<div>'+button('Gợi ý 1 từ','help','data-dict-hint')+'</div>':''}`);
  }
  const phrase=t==='listen_phrase_match';
  const slots = q.answer.map((_,i)=>`<button type="button" class="chip" data-slot="${i}" aria-label="Vị trí ${i+1}">___</button>`).join('');
  return heading(phrase?'Nghe rồi ghép các từ thành cụm đúng':'Nghe rồi xếp các từ thành câu đúng',
    '',phrase?'':help)+(phrase?sample:numbered)+
    anchors(`<div class="tray"><span class="tray-empty">Chạm thẻ từ bên dưới để ${phrase?'ghép cụm':'xếp câu'}</span><div class="chip-grid order" data-target>${slots}</div></div><div class="chip-grid order">
      ${bank.map((word,i)=>`<button type="button" class="chip" data-token="${i}">${esc(word)}</button>`).join('')}</div>${phrase?'<span class="academy-count">Đã ghép '+index+' / '+count+' cụm</span>':''}`);
}

export function createStudioCamera(root) {
  let stream = null;
  let pending = null;
  let message = '';

  function stop() {
    pending = null;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    message = '';
  }

  function sync() {
    const camera = root.querySelector('[data-studio-camera]');
    if (!camera) {
      stop();
      return;
    }

    const preview = camera.querySelector('video');
    const toggle = camera.querySelector('[data-camera-toggle]');
    if (preview.srcObject !== stream) preview.srcObject = stream;
    preview.hidden = !stream;
    camera.toggleAttribute('data-camera-active', Boolean(stream));
    toggle.disabled = Boolean(pending);
    toggle.querySelector('span').textContent = stream ? 'Tắt camera' : pending ? 'Đang mở…' : 'Bật camera';
    root.querySelector('[data-camera-message]').textContent = message;
  }

  async function toggleCamera() {
    if (stream) {
      stop();
      sync();
      return;
    }
    if (pending) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      message = 'Trình duyệt chưa hỗ trợ camera.';
      sync();
      return;
    }

    message = '';
    const request = navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    pending = request;
    sync();
    try {
      const cameraStream = await request;
      if (pending !== request) {
        cameraStream.getTracks().forEach(track => track.stop());
        return;
      }
      stream = cameraStream;
      cameraStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (stream !== cameraStream) return;
        stop();
        message = 'Camera đã ngắt kết nối.';
        sync();
      }, { once: true });
    } catch {
      if (pending === request) message = 'Chưa mở được camera. Em có thể tiếp tục thu âm.';
    } finally {
      if (pending === request) {
        pending = null;
        sync();
      }
    }
  }

  root.addEventListener('click', event => {
    if (event.target.closest('[data-camera-toggle]')) toggleCamera();
  });
  window.addEventListener('pagehide', () => {
    stop();
    sync();
  });

  return { sync };
}

export function sceneTabs(index, total) {
  const first = Math.max(0,Math.min(index-1,total-3));
  const positions = Array.from({length:Math.min(total,3)},(_,offset)=>first+offset);
  const target = i => (i+total)%total;
  return `<div class="studio-scenes" role="group" aria-label="Chọn cảnh">
    <div class="scene-line">
      <button type="button" data-scene="${target(index-1)}" data-scene-nav="prev" aria-label="Cảnh trước" ${total<=1?'disabled':''}>${icon('left')}</button>
      <div class="scene-viewport">${positions.map(i=>`<button type="button" data-scene="${i}"${i===index?' aria-current="true"':''}>Cảnh ${i+1}</button>`).join('')}</div>
      <button type="button" data-scene="${target(index+1)}" data-scene-nav="next" aria-label="Cảnh sau" ${total<=1?'disabled':''}>${icon('right')}</button>
    </div>
    <div class="scene-status"><progress max="${total}" value="${index+1}" aria-label="Vị trí cảnh"></progress><span>Cảnh ${index+1}/${total}</span></div>
  </div>`;
}


export function academyFrame({ fields, lesson, cursor, index, href, statuses, body, action, locked, esc }) {
  const stages = lesson.steps;
  const displayed=lesson.sampleStageCount?Array.from({length:lesson.sampleStageCount},(_,i)=>stages.findIndex(item=>item.index===i+1)):stages.map((_,i)=>i);
  const activePosition=displayed.indexOf(cursor);
  const dots = displayed.map((i, position) => {
    if(i<0)return '<span class="academy-stage pending" aria-label="Chặng '+(position+1)+' · chưa có dữ liệu mẫu"><img alt="" src="../assets/academy/map-unit-lavender.webp"></span>';
    const item=stages[i];
    const current = i === cursor;
    const done = statuses.get(i+':done') === true;
    return '<button type="button" class="academy-stage '+(current?'current':done?'done':'pending')+'" data-stage="'+i+'" aria-expanded="false" '+(current?'aria-current="step" ':'')+
      'aria-label="'+esc('Chặng '+item.index+' · '+item.title)+'"><img alt="" src="../assets/academy/map-unit-'+(current||done?'gold':'lavender')+'.webp">'+
      (current?'<span class="stage-runner">'+icon('star')+'</span>':done?'<span class="stage-tick">'+icon('check')+'</span>':'')+'</button>';
  }).join('');
  return '<header class="academy-top"><a class="academy-exit" href="'+href+'" aria-label="Thoát bài học">'+icon('close')+'</a>'+
    '<div class="academy-name"><strong>Unit '+fields.unit+' · Lesson '+fields.lesson+'</strong><small>'+esc(stages[cursor].title)+'</small></div>'+
    '<nav class="academy-track" aria-label="Các chặng của bài học" style="--done:'+(100*activePosition/Math.max(1,displayed.length-1))+'%"><span class="academy-rail" aria-hidden="true"></span>'+dots+'</nav></header>'+
    '<section class="academy-work">'+body+'</section>'+
    '<footer class="study-footer academy-dock"><div><div class="academy-feedback"><picture hidden data-feedback-wolf><source media="(max-width: 600px)"><img alt=""></picture>'+
    '<div><strong data-feedback role="status"></strong><small data-feedback-detail></small></div></div><div class="academy-actions">'+
    '<button class="study-secondary" data-retry hidden>Làm lại</button><button class="study-primary" data-next '+(locked?'disabled':'')+'>'+esc(action)+'</button></div></div></footer>'+
    '<button type="button" class="academy-report" data-report aria-label="Báo sự cố">'+icon('flag')+'<span>Báo sự cố</span></button>'+
    '<dialog class="academy-report-panel"><form method="dialog"><button aria-label="Đóng">×</button></form><h2>Báo sự cố</h2><form data-issue><label>Chọn vấn đề<select required><option value="">Chọn vấn đề</option><option>Âm thanh hoặc video</option><option>Nội dung hoặc đáp án</option><option>Giao diện hoặc thao tác</option><option>Khác</option></select></label><label>Mô tả thêm<textarea maxlength="500" rows="3"></textarea></label><button class="minor" type="submit">Gửi</button><p role="status"></p></form></dialog>'+
    '<dialog class="academy-steps" aria-labelledby="academy-steps-title"></dialog>';
}
export function openStage(root, stage, item, current, question, count, statuses, esc, trigger, onChoose) {
  const dialog = root.querySelector('.academy-steps');
  if (dialog.open) dialog.close();
  const rows = Array.from({length: count}, (_, i) => {
    const result = statuses.get(stage+':'+i);
    const state = result===true?'correct':result===false?'wrong':stage===current&&i===question?'current':'pending';
    const names={correct:'Đã làm · đúng',wrong:'Đã làm · sai',current:'Đang làm',pending:'Chưa làm'};
    return '<button type="button" data-question="'+i+'" class="'+state+'"><span aria-hidden="true">'+icon(state==='correct'?'check':state==='wrong'?'close':'star')+
      '</span><b>'+(['video','grammar_board','text_block'].includes(item.type)?'Nội dung':item.type==='vocabulary_board'?'Nhóm '+(i+1):'Câu '+(i+1))+'</b><small>'+names[state]+'</small></button>';
  }).join('');
  dialog.innerHTML='<header><div><small>Chặng '+item.index+'</small><h2 id="academy-steps-title">'+esc(item.title)+'</h2></div>'+
    '<form method="dialog"><button type="submit" aria-label="Đóng">'+icon('close')+'</button></form></header><div class="academy-step-list">'+rows+'</div>';
  const triggerBox = trigger.getBoundingClientRect();
  dialog.style.setProperty('--anchor', Math.max(12, Math.min(innerWidth-340,triggerBox.left+triggerBox.width/2-164))+'px');
  trigger.setAttribute('aria-expanded','true');
  const controller = new AbortController();
  dialog.addEventListener('close',()=>{trigger.setAttribute('aria-expanded','false');controller.abort();},{once:true});
  dialog.addEventListener('click',event=>{
    const choice=event.target.closest('[data-question]');
    if(choice){dialog.close();onChoose(Number(choice.dataset.question));}
    else if(event.target===dialog)dialog.close();
  },{signal:controller.signal});
  dialog.showModal();
}

export function bindAcademyMedia(root) {
  const work=root.querySelector('.academy-work'), content=document.createElement('div');
  content.className='academy-content';
  const head=work.firstElementChild;
  content.append(...[...work.children].slice(1));
  const question=content.querySelector(':scope > .question-row');
  const controls=content.querySelector(':scope > .player');
  if(question&&controls){
    const group=document.createElement('div');group.className='academy-prompt-group';
    question.before(group);group.append(question,controls);
  }
  work.append(content);
  const center=()=>{
    const headBottom=head.getBoundingClientRect().bottom+window.scrollY;
    const footerHeight=root.querySelector('.academy-dock').offsetHeight;
    const available=innerHeight-headBottom-footerHeight;
    const spare=Math.round((available-content.offsetHeight)*.45);
    content.style.marginTop=Math.max(0,spare)+'px';
  };
  const layout=new ResizeObserver(center);
  layout.observe(content);
  const disconnect=new MutationObserver(()=>{
    if(!content.isConnected){layout.disconnect();disconnect.disconnect();}
  });
  disconnect.observe(root,{childList:true});
  requestAnimationFrame(center);
  const issue=root.querySelector('[data-issue]');
  issue.addEventListener('submit',event=>{event.preventDefault();issue.querySelector('[role=status]').textContent='Báo cáo chưa được gửi trên trang này.';});
  const players=[...root.querySelectorAll('.player:has(audio)')];
  function play(audio,rate) {
    if(!audio)return;
    if(rate)audio.playbackRate=rate;
    if(audio.paused)audio.play().catch(()=>{const note=audio.parentElement.querySelector('small');if(note)note.textContent='Chưa phát được âm thanh.';});
    else if(!rate)audio.pause();
  }
  for(const player of players){
    const audio=player.querySelector('audio'), seek=player.querySelector('input'), time=player.querySelector('[data-audio-time]'), skip=player.querySelector('[data-audio-skip]');
    const stamp=value=>Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0');
    const update=()=>{
      if(!Number.isFinite(audio.duration))return;
      seek.disabled=false;seek.max=audio.duration;seek.step=.01;seek.value=audio.currentTime;
      time.textContent=stamp(audio.currentTime)+' / '+stamp(audio.duration);
      skip.hidden=audio.duration<10;
    };
    audio.addEventListener('loadedmetadata',update);audio.addEventListener('timeupdate',update);
    audio.addEventListener('play',()=>player.classList.add('is-playing'));
    audio.addEventListener('pause',()=>player.classList.remove('is-playing'));
    seek.addEventListener('input',()=>{audio.currentTime=Number(seek.value);});
    player.addEventListener('click',event=>{
      const btn=event.target.closest('button');if(!btn)return;
      if(btn.hasAttribute('data-play'))play(audio);
      if(btn.dataset.speed){
        audio.playbackRate=Number(btn.dataset.speed);
        player.querySelectorAll('[data-speed]').forEach(el=>el.setAttribute('aria-current',el===btn));
      }
      if(btn.dataset.seek&&Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+Number(btn.dataset.seek)));
    });
  }
  for(const button of root.querySelectorAll('[data-audio-shortcut]')){
    button.addEventListener('click',()=>play(players[0]?.querySelector('audio'),Number(button.dataset.audioShortcut)));
  }
}
