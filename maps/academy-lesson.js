const icons = {
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  help: '<path d="M8 8a4 4 0 1 1 6 3.5c-1.6.9-2 1.7-2 3M12 19h.01"/>',
  play: '<path fill="currentColor" stroke="none" d="M8 5v14l11-7z"/>',
  sound: '<path d="M4 10v4h3l5 4V6l-5 4zm12-1a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 11v1a6 6 0 0 0 12 0v-1m-6 7v3m-3 0h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  camera: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3"/><path d="M7 6l2-3h6l2 3"/>',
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
    <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">
    <button type="button" class="play" data-lesson-video data-video-url="${esc(src)}"
      data-video-start="${options?.start??''}" data-video-end="${options?.end??''}" aria-label="Phát video bài học">${icon('play')}</button>
    </div>`;
}

function questionHeading(title, eyebrow, tools, esc) {
  return `<div class="head">${eyebrow ? '<div class="eyebrow">'+eyebrow+'</div>' : ''}
    <div class="question-row"><h1>${esc(title)}</h1>${tools ? '<div class="tools">'+tools+'</div>' : ''}</div></div>`;
}

export function academyPrompt(ctx) {
  const { item, q, index, count, esc, picture, video, sound, bank, deck, pair, choice, typed, ordered,
    spoken, recording } = ctx;
  const t = item.type;
  const poster = (src, options, image, transcript) => lessonPoster(src, options, image, video, esc, transcript);
  const help = button('', 'help', 'data-help aria-label="Xem hướng dẫn"').replace('class="minor"', 'class="minor icon-only"');
  const review = q.media?.review ? button('Xem lại video','play','data-review aria-expanded="false"') : '';
  const tools = review+(item.instructions || q.hint || spoken || typed || t==='card_match' || ordered ? help : '');
  const number = item.questions?.length ? 'Câu '+(index+1)+'/'+count : '';
  const heading = (title, caption=number, actions=tools) => questionHeading(title, caption, actions,esc);
  const media = q.media ?? item.media;
  const transcript = q.transcript ?? item.transcript;
  const sample = media?.audio ? sound(media.audio) : typeof transcript==='string' ? spokenSample() : '';
  const anchors = html => '<div class="anchors">'+html+'</div>';
  if (t==='video') {
    const lines = (item.transcript??[]).map(line=>line.time==null
      ? `<p${/^Scene /i.test(line.text)?' class="scene-start"':''}>${esc(line.text)}</p>`
      : `<button type="button" data-time="${Number(line.time)}">${esc(line.text)}</button>`).join('');
    const player = poster(item.media?.video,{},item.media?.poster,true);
    return heading(item.title,'','')+`<div class="storygrid">${player}${lines?
      '<aside class="transcript"><h2>Transcript</h2>'+scroll(lines)+'</aside>':''}</div>`;
  }
  if (t==='vocabulary_board') {
    const cards = item.cards??[];
    const words = cards.slice(index*5,index*5+5).map(card=>`<article class="word">
      ${picture(card.image,card.meaning||card.word)}<h2>${esc(card.word)}</h2>
      <small>${esc(card.phonetic)}</small><p><b>${esc(card.meaning)}</b></p><p>${esc(card.example)}</p>${sound(card.audio)}</article>`).join('');
    return heading('Bỏ túi những từ mới','Từ '+(index*5+1)+'–'+Math.min((index+1)*5,cards.length)+' / '+cards.length,'')+
      scroll('<div class="vocab">'+words+'</div>')+`<div class="vocab-pages">${index?button('','left','data-vocab-prev aria-label="Nhóm trước"'):''} Nhóm ${index+1} / ${count}</div>`;
  }
  if (t==='grammar_board'||t==='text_block') {
    const reading = (item.content??[]).map(line=>'<p class="body-copy">'+esc(line)+'</p>').join('')+
      (item.images??[]).map(image=>picture(image.src||image,image.alt||'Bảng ngữ pháp','grammar-image')).join('');
    return heading(item.title,'','')+scroll(reading);
  }
  if (pair) {
    return heading('Lật thẻ tìm cặp từ và nghĩa','<span data-pairs>0/'+item.pairs.length+' cặp</span>',help)+
      anchors('<div class="tiles">'+deck.map(({card},i)=>`<button type="button" class="tile" data-pair="${i}" aria-label="Lật thẻ ${i+1}" aria-pressed="false">
        <span aria-hidden="true">${icon('star')}</span><span hidden>${picture(card.image)}${esc(card.text)}</span></button>`).join('')+'</div>');
  }
  if (spoken) {
    const shadow = t==='dubbing';
    const tabs = shadow ? ctx.scenes() : `<div class="chip-grid order" aria-label="Chọn câu">${item.questions.map((_,i)=>
      `<button type="button" class="chip" data-scene="${i}" aria-pressed="${i===index}">${i+1}</button>`).join('')}</div>`;
    const sampleButton = `<button type="button" class="play" ${q.media?.audio?'data-voice-sample':'data-speak'} aria-label="Nghe câu mẫu">${icon('play')}</button>`;
    const voice = `<div class="voice">${tabs}<div class="bubble">${sampleButton}<span class="example">${esc(q.prompt)}</span>
      ${q.media?.audio?`<audio class="voice-sample" src="${esc(q.media.audio)}" preload="none" hidden></audio>`:''}</div>
      <div class="rec${recording?' recorded':''}">${wave}<div class="mic-row">
        <button type="button" class="mic" data-record aria-label="${shadow?'Bắt đầu lồng tiếng':'Bắt đầu nói'}">${icon('mic')}</button>
        <span class="clock" data-clock>00:00</span></div>
        <p class="rec-instruction">${shadow?'Bắt đầu lồng tiếng':'Bấm mic để bắt đầu nói'}</p>
        <div role="status" data-recording>${recording?sound(recording):''}</div>
        <div class="shortcut" data-record-actions${recording?'':' hidden'}>
          ${button('Nghe lại','play','data-replay')}${button('Thu lại','mic','data-rerecord')}</div></div></div>`;
    return heading(shadow?'Thu giọng của em khớp với lời thoại':'Nghe Mây nói, rồi đến lượt em!',shadow?'Lồng tiếng':'',help)+
      `<div class="speaking ${shadow?'shadow':'repeat'}">${shadow?poster(item.media?.video,{start:q.media?.start,end:q.media?.end},item.media?.poster):''}${voice}</div>`;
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
    return heading(prompt, cloud?'':number)+sample+reviewHost+picture(questionImage,'Hình minh họa','illustration')+
      anchors(`<div role="group" aria-label="Chọn đáp án" class="${cloud?'chip-grid':'choices '+(images?'pictures':questionImage?'':'stack')}">${cards}</div>
      ${cloud?'<span class="eyebrow" data-selection-count>Đã chọn 0 từ</span>':''}`);
  }
  if (typed) {
    if(t==='listen_fill_blank'){
      let blank=0;
      const sentence=q.words.map((word,i)=>q.blankIndices.includes(i)
        ? `<input class="put" data-answer aria-label="Ô trống ${++blank}" autocomplete="off" spellcheck="false" placeholder="___">`
        : '<span>'+esc(word)+'</span>').join(' ');
      return heading('Nghe rồi gõ từ còn thiếu',number,help)+sample+anchors('<div class="sentence">'+sentence+'</div>');
    }
    const dict=t==='listen_write';
    const shortcuts=dict?'<div class="dictation"><div class="modes">'+button('Cơ bản','book','data-dict-mode="basic" aria-pressed="true"')+
      button('Nâng cao','bolt','data-dict-mode="advanced" aria-pressed="false"')+'</div><div class="shortcut">'+
      button('Nghe','sound','data-audio-shortcut="1"')+button('Nghe chậm','clock','data-audio-shortcut=".75"')+'</div></div>':'';
    const prompt=dict?'Nghe rồi viết lại câu em nghe được':'Nghe rồi tìm và sửa từ sai';
    return heading(prompt,number,help)+shortcuts+sample+anchors(
      (dict?'':`<div class="sentence">${esc(q.prompt)}</div>`)+
      `<label class="field">${dict?'':'Nhập từ/cụm đúng'}<input class="put" data-answer autocomplete="off" spellcheck="false"
        aria-label="${dict?'Câu em nghe được':'Nhập từ/cụm đúng'}" placeholder="${dict?'Gõ câu em nghe được…':''}"></label>
      ${dict?'<div>'+button('Gợi ý 1 từ','help','data-dict-hint')+'</div>':''}`);
  }
  const phrase=t==='listen_phrase_match';
  const slots = q.answer.map((_,i)=>`<button type="button" class="chip" data-slot="${i}" aria-label="Vị trí ${i+1}">___</button>`).join('');
  return heading(phrase?'Nghe rồi ghép các từ thành cụm đúng':'Nghe rồi xếp các từ thành câu đúng',
    phrase?index+'/'+count+' cụm':number,phrase?'':help)+sample+
    anchors(`<div class="tray"><div class="chip-grid order">${slots}</div></div><div class="chip-grid order">
      ${bank.map((word,i)=>`<button type="button" class="chip" data-token="${i}">${esc(word)}</button>`).join('')}</div></div>`);
}

export function sceneTabs(index, total, recorded) {
  const positions = [...new Set([index>0?index-1:total-1,index,index+1<total?index+1:0])];
  const target = i => (i+total)%total;
  return `<div class="scene-line" aria-label="Carousel chọn cảnh">
    <button type="button" data-scene="${target(index-1)}" aria-label="Cảnh trước">${icon('left')}</button>
    <div class="scene-viewport">${positions.map(i=>`<button type="button" data-scene="${i}"${i===index?' aria-current="true"':''}>Cảnh ${i+1}</button>`).join('')}</div>
    <button type="button" data-scene="${target(index+1)}" aria-label="Cảnh sau">${icon('right')}</button></div>
    <div class="scene-status"><div class="dots" aria-label="Chọn cảnh">${Array.from({length:total},(_,i)=>
      `<button type="button" data-scene="${i}" aria-label="Cảnh ${i+1}"${i===index?' aria-current="true"':''}></button>`).join('')}</div>
      <p data-scene-status>Đã thu ${recorded}/${total} cảnh</p></div>`;
}

export function academyFrame({ label, title, href, progress, dots, count, body, action, locked, esc }) {
  const stars = [[2,62,20,.57],[5,22,12,.58],[9,58,8,.44],[15,73,7,.36],[84,30,9,.32],[89,73,11,.45],[96,22,16,.57],[98,71,10,.51]];
  return `<header class="top"><div class="top-meta"><a class="close" href="${href}" data-study-exit aria-label="Thoát bài học">${icon('close')}</a>
    <span class="crumb">${esc(label)}</span><p class="name">${esc(title)}</p>
    <button type="button" class="help" data-help aria-label="Xem hướng dẫn">${icon('help')}</button></div>
    <nav class="track" aria-label="Các mốc của bài học"><progress class="a11y-progress" value="${progress}" max="100" aria-label="Tiến độ bài học"></progress>
      <span class="progress" style="--progress:${progress}%"></span>${dots.map((dot,i)=>dot.replace('<button ', '<button style="left:'+100*i/Math.max(1,count-1)+'%" ')).join('')}</nav></header>
    <section class="academy-card" aria-label="Nội dung bài học">${body}<div class="wolf-space" hidden></div><img class="wolf" data-feedback-wolf alt="" hidden></section>
    <footer class="dock" data-lesson-footer><div class="dock-stars">${stars.map(([x,y,size,alpha])=>
      icon('star',`style="--x:${x}%;--y:${y}%;--size:${size}px;--alpha:${alpha}"`)).join('')}</div>
    <p class="feedback" data-feedback role="status"></p><div class="actions"><button class="game" data-retry hidden>Làm lại</button>
    <button class="game next" data-next ${locked?' disabled':''}>${action}</button></div></footer>`;
}

export function sizeAcademy(root) {
  const card = root.querySelector('.academy-card');
  if (!card) return;
  // Measure the shell without its illustrations so results can shrink as well
  // as grow when a viewport, prompt or answer list changes.
  const pictures = card.querySelectorAll('.illustration,.answer-image');
  if (pictures.length) {
    card.style.setProperty('--image-cap','0px');
    const available = parseFloat(getComputedStyle(card).maxHeight);
    const measured = card.getBoundingClientRect().height;
    const cap = Math.floor(Math.min(innerWidth<768?150:200,available*.3,measured*.3/.7,available-measured));
    card.style.setProperty('--image-cap',Math.max(0,cap)+'px');
  }
  for (const el of card.querySelectorAll('.content-scroll')) {
    el.parentElement.toggleAttribute('data-scroll',el.scrollHeight-el.clientHeight-el.scrollTop>1);
  }
}
