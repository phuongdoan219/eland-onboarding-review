(() => {
  'use strict';

  const choices = new Set(['multiple_choice', 'listen_choose', 'listen_choose_multi']);
  const typed = new Set(['listen_find_error', 'listen_write']);
  const spoken = new Set(['listen_repeat', 'dubbing']);
  const orderedTypes = new Set(['listen_arrange', 'listen_fill_blank']);
  const pairTypes = new Set(['card_match', 'matching', 'listen_collocation']);
  const headings = {
    listen_choose: 'Listen and choose the correct answer', listen_choose_multi: 'Nghe rồi chọn tất cả các từ đúng',
    listen_arrange: 'Nghe và sắp xếp từ', listen_fill_blank: 'Nghe và điền vào chỗ trống',
    listen_find_error: 'Nghe và sửa lỗi sai', listen_write: 'Nghe và chép lại',
    listen_repeat: 'Listen & Repeat', dubbing: 'Shadowing Challenge'
  };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const picture = (src, alt='', cls='') => src ? '<img class="'+cls+'" src="'+esc(src)+'" alt="'+esc(alt)+'">' : '';
  const audio = src => src ? `<div class="study-sound">
    <audio preload="none" src="${esc(src)}" hidden></audio><button type="button" data-play aria-label="Phát âm thanh">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="study-play" d="M8 4v16l13-8z"/><path class="study-pause" d="M7 4h4v16H7zm6 0h4v16h-4z"/></svg></button>
    <input type="range" min="0" max="100" value="0" aria-label="Vị trí phát âm thanh" disabled>
    <small role="status"></small></div>` : '';
  const landscapes = {
    'pre-a1': '53a536a0b2a67ec3d0e72b78.webp', a1: 'e32733e9835a882c723b1754.webp',
    'pre-a2': '4f7bb001ff9a37bd1c8ba484.webp', a2: '3d5e0489490917a5e85b07ec.webp'
  };
  const cheers = {
    correct: ['Giỏi lắm!', 'Chính xác!', 'Tuyệt vời!', 'Làm tốt lắm!'],
    wrong: ['Gần đúng rồi!', 'Thử lại nhé!', 'Cố thêm chút nữa!', 'Sói cổ vũ bạn!']
  };
  const academyBackgrounds = ['kham-pha', 'giai-ma', 'ren-luyen', 'toa-sang'];
  const normalize = text => String(text ?? '').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]+$/g,'').replace(/\s+/g,' ').trim();
  const same = (a,b) => a.length===b.length && a.every((x,i)=>normalize(x)===normalize(b[i]));
  const shuffle = (items,seed) => items.map((item,i)=>[item,(i*747796405+seed*271837493)>>>0]).sort((a,b)=>a[1]-b[1]).map(e=>e[0]);
  function video(url, {start,end,autoplay}={}, poster) {
    if(!url)return '';
    const media = new URL(url,location.href);
    if(!['https:','http:'].includes(media.protocol))return '';
    if(['youtube.com','www.youtube.com','www.youtube-nocookie.com','youtu.be'].includes(media.hostname)){
      const id=media.searchParams.get('v')??media.pathname.split('/').filter(Boolean).at(-1);
      if(!/^[\w-]{11}$/.test(id))return '';
      const params=new URLSearchParams({rel:'0',playsinline:'1'});
      if(start!=null)params.set('start',Math.floor(start));
      if(end!=null)params.set('end',Math.ceil(end));
      if(autoplay)params.set('autoplay','1');
      return '<iframe class="study-video" title="Video bài học" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen src="https://www.youtube-nocookie.com/embed/'+id+'?'+esc(params)+'"></iframe>';
    }
    const fragment=start==null?'':'#t='+start+(end==null?'':','+end);
    return '<video class="study-video" controls playsinline preload="metadata" '+(autoplay?'autoplay ':'')+
      (poster?'poster="'+esc(poster)+'" ':'')+'src="'+esc(media.href+fragment)+'"></video>';
  }

  async function mount({journey,fields,mapUrl,showFallback,testMode,sample}) {
    const root=document.querySelector('[data-study]');
    if(!root||!root.hidden)return;
    root.hidden=false;
    let lesson;
    try {
      root.innerHTML='<p class="study-empty" role="status">Đang tải bài học…</p>';
      lesson=sample;
      if(!lesson){
        const res=await fetch('../data/lessons/'+fields.map+'/u'+fields.unit+'-l'+fields.lesson+'.json');
        if(!res.ok)throw Error('Không tải được bài học.');
        lesson=await res.json();
      }
      if(lesson?.map!==fields.map||lesson.unit!==fields.unit||lesson.lesson!==fields.lesson||
        !Array.isArray(lesson.steps)||!lesson.steps.length||!lesson.steps.every(step=>typeof step?.type==='string'))throw Error('Dữ liệu không khớp với bài học.');
    } catch {
      root.hidden=true;
      root.replaceChildren();
      showFallback();
      return;
    }
    document.querySelector('.lesson-header').hidden=true;
    root.style.setProperty('--study-landscape', 'url("../assets/'+landscapes[fields.map]+'")');
    const academy = fields.map === 'pre-a1';
    const view = academy ? await import('./academy-lesson.js') : null;
    const textInput = type => typed.has(type) || (academy && type==='listen_fill_blank');
    const ordering = type => type==='listen_phrase_match' || (orderedTypes.has(type)&&!textInput(type));
    const sound = src => src ? (view ? view.compactAudio(src,esc) : audio(src)) : '';
    if (academy) {
      root.dataset.academyLesson = fields.lesson;
      root.style.setProperty('--academy-landscape', 'url("../assets/academy-'+academyBackgrounds[fields.lesson-1]+'.webp")');
    }
    const rewards = window.ELandRewards;
    const learning = window.ELandLearning;
    const wolf = (pose, css) => picture('../assets/'+journey.mascot(pose), '', css);
    const definitions = {};
    lesson.steps.forEach((item, cursor) => {
      if (pairTypes.has(item.type) && item.pairs?.length) {
        definitions[cursor+':0'] = { skill: item.skill, raw: 1 };
      } else if (choices.has(item.type)||textInput(item.type)||spoken.has(item.type)||ordering(item.type)) {
        item.questions?.forEach((q,index) => {
          if (realAnswer(q)) definitions[cursor+':'+index] = { skill: q.skill, raw: q.points || 1 };
        });
      }
    });
    const maxScore = Object.values(definitions).reduce((sum,q)=>sum+q.raw,0);
    const track = (...args) => { if (!testMode) journey.track(...args); };
    const initial = testMode ? { questions: {} } : learning.history(fields);
    const practice = !testMode && new URLSearchParams(location.search).get('practice') === 'incorrect';
    const currentTargets = Object.keys(definitions).filter(id=>initial.questions[id] &&
      initial.questions[id].latest<initial.questions[id].max);
    const fullKey='eland:lesson-play:v1:'+fields.map+':'+fields.unit+':'+fields.lesson;
    const practiceKey=fullKey+':incorrect';
    const savedPractice=practice ? readRun(practiceKey) : null;
    const targets=practice ? (savedPractice?.run?.targets || currentTargets).filter(id=>Object.hasOwn(definitions,id)) : [];
    const key=targets.length ? practiceKey : fullKey;
    const saved=testMode ? null : targets.length ? savedPractice : readRun(fullKey);
    const run=saved?.run || {
      id: crypto.randomUUID(), targets,
      mastered: Object.keys(definitions).every(id=>initial.questions[id]?.latest===initial.questions[id]?.max && initial.questions[id])
    };
    run.targets=targets;
    const answers=saved?.answers || {};
    let finishing=false;
    let recorded=Promise.resolve();
    const within=(value,max)=>Math.max(0,Math.min(Number.isInteger(value)?value:0,max));
    let cursor=within(saved?.cursor,lesson.steps.length-1);
    let maxSeen=within(Math.max(cursor,saved?.maxSeen||0),lesson.steps.length-1);
    let index=within(saved?.index,count(lesson.steps[cursor])-1);
    let targetIndex=within(saved?.targetIndex,targets.length-1);
    if(targets.length)[cursor,index]=targets[targetIndex].split(':').map(Number);
    let scores=saved?.scores && typeof saved.scores==='object'?saved.scores:{};
    let picks=[], matched=new Set(), checked=false, pairBusy=false;
    let generation=0, micPending=false, recorder, stream, recording, clock, speechRate=1;
    const sceneAudio = new Map();
    let scrollObserver, tester;
    const step=()=>lesson.steps[cursor];
    const question=()=>step().questions?.[index]??{};
    const query=selector=>root.querySelector(selector);
    const persist=()=>{if(!testMode)journey.write(key,JSON.stringify({cursor,maxSeen,index,scores,run,answers,targetIndex}));};
    function readRun(slot){try{return JSON.parse(journey.read(slot));}catch{return null;}}
    function realAnswer(q) { return !q.missing?.some(x=>['answer','options','interaction','pairs'].includes(x.field)); }
    function count(item){
      return item.type==='vocabulary_board'?Math.max(1,Math.ceil((item.cards?.length??0)/5)):Math.max(1,item.questions?.length??0);
    }
    function assessable(){
      const s=step(), t=s.type;
      if(pairTypes.has(t))return Boolean(s.pairs?.length);
      return Boolean(s.questions?.length&&realAnswer(question())&&(choices.has(t)||textInput(t)||spoken.has(t)||ordering(t)));
    }
    function clear(keepScenes=false){
      generation++;
      micPending=false;
      clearInterval(clock);
      speechRate=1;
      if(recorder?.state==='recording')recorder.stop();
      stream?.getTracks().forEach(track=>track.stop()); stream=null; recorder=null;
      if(!keepScenes){
        for(const url of sceneAudio.values())URL.revokeObjectURL(url);
        sceneAudio.clear();
        if(!academy&&recording)URL.revokeObjectURL(recording);
      }
      recording=null;
      window.speechSynthesis?.cancel();
      root.querySelectorAll('audio,video').forEach(el=>el.pause());
      picks=[]; matched=new Set(); checked=false; pairBusy=false;
    }
    async function finish(){
      if(finishing)return;
      finishing=true;
      query('[data-next]').disabled=true;
      await recorded;
      const ep=testMode?0:await learning.finish(fields,run,definitions,answers);
      const score=Math.round(Object.values(scores).reduce((a,b)=>a+Number(b||0),0)*100)/100;
      const denominator=targets.length?targets.reduce((sum,id)=>sum+definitions[id].raw,0):maxScore;
      const percent=denominator?Math.min(100,score/denominator*100):0;
      const stars=percent>=100?3:percent>=75?2:percent>=50?1:0;
      if(!testMode){
        if(!targets.length){
          journey.completeLesson(fields.map,fields.unit,fields.lesson);
          journey.saveLessonStars(fields.map,fields.unit,fields.lesson,stars);
        }
        track('web_lesson_complete',{...fields,score});
        journey.write(key,'');
      }
      scrollObserver?.disconnect();
      root.dataset.screen='lesson_complete';
      const nextUnit = fields.lesson===4 ? fields.unit+1 : fields.unit;
      const nextLesson = fields.lesson===4 ? 1 : fields.lesson+1;
      const hasNext=journey.knownLesson(fields.map,nextUnit,nextLesson);
      const nextUrl=new URL(location.href);
      nextUrl.searchParams.delete('practice');
      if(testMode){nextUrl.searchParams.delete('buoc');nextUrl.searchParams.delete('cau');}
      nextUrl.searchParams.set('unit',nextUnit);
      nextUrl.searchParams.set('lesson',nextLesson);
      const reviewUrl=new URL(location.href);
      reviewUrl.searchParams.set('practice','incorrect');
      const canCorrect=!testMode&&learning.canReview(fields);
      root.innerHTML=`<section class="study-empty study-completion">
        <div class="study-completion-counter"><span class="reward-counter" data-star-count><span aria-hidden="true">★</span><b></b></span></div>
        ${wolf('xong-bai','study-celebrate')}<h1>${targets.length?'Hoàn thành ôn tập!':'Hoàn thành bài học!'}</h1><p>${esc(lesson.unitTitle)} · ${esc(lesson.title)}</p>
        <strong class="study-percent">${new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(percent)}% đúng</strong>
        ${ep?`<p class="study-ep-earned">+${ep} EP</p>`:''}
        ${!targets.length?`<div class="study-stars" aria-label="${stars} trên 3 sao">${[1,2,3].map(n=>`<span aria-hidden="true" class="${n<=stars?'earned':''}">★</span>`).join('')}</div>`:''}
        <div class="study-result-actions">${hasNext?`<a class="study-primary" data-track="lesson_next" href="${esc(nextUrl.href)}">Học bài tiếp</a>`:''}
        <a class="${hasNext?'study-secondary':'study-primary'}" data-track="lesson_complete_back_map" href="${esc(mapUrl.href)}">Về bản đồ</a>
        ${canCorrect?`<a class="study-secondary" data-track="lesson_review_incorrect" href="${esc(reviewUrl.href)}">Ôn câu sai</a>`:''}</div></section>`;
      query('[data-track=lesson_next]')?.addEventListener('click',()=>track('lesson_next',{...fields,next_unit:nextUnit,next_lesson:nextLesson}));
      if (!testMode && journey.read(journey.zaloJoinedKey) !== '1') {
        const result = query('.study-empty');
        result.insertAdjacentHTML('beforeend', `
          <aside class="study-zalo-invite">
            <img src="../assets/zalo.svg" alt="" width="29" height="29">
            <p>Ba mẹ vào nhóm Zalo để được nhắc con học mỗi tối</p>
            <a class="entry-action entry-share" data-track="lesson_complete_zalo_join" target="_blank" rel="noopener noreferrer">Tham gia nhóm</a>
          </aside>`);
        const invite = query('.study-zalo-invite');
        const join = invite.querySelector('a');
        join.href = journey.zaloGroupUrl;
        join.addEventListener('click', () => {
          const copied = journey.joinZalo('lesson_complete', fields, fields.map);
          invite.remove();
          query('a').focus();
          copied.then(success => {
            if (!success) return;
            const status = document.createElement('p');
            status.setAttribute('role', 'status');
            status.textContent = journey.copiedMessage;
            result.append(status);
            setTimeout(() => status.remove(), 5000);
          });
        });
        const syncInvite = () => {
          if (journey.read(journey.zaloJoinedKey) === '1') invite.remove();
        };
        window.addEventListener('storage', syncInvite);
        window.addEventListener('pageshow', syncInvite);
      }
      query('a').focus();
      rewards.refreshCounters();
      if(!testMode&&!targets.length)rewards.grantLesson(fields);
      tester?.update(cursor,false);
    }
    function next(){
      if(finishing)return;
      if(targets.length){
        clear();
        if(targetIndex+1===targets.length){finish();return;}
        [cursor,index]=targets[++targetIndex].split(':').map(Number);
        render();
        return;
      }
      const voice = academy && spoken.has(step().type);
      const nextScene = voice ? step().questions.findIndex((_, i)=>!Object.hasOwn(scores,cursor+':'+i)) : -1;
      const more = voice ? nextScene>=0 : index+1<count(step());
      const completedStep = !testMode && assessable() && !more ? step().index : null;
      clear(voice&&more);
      if(more){
        index=voice?nextScene:index+1;
        recording=sceneAudio.get(index);
      }
      else if(cursor+1<lesson.steps.length){cursor++;index=0;maxSeen=Math.max(maxSeen,cursor);}
      else{
        if(completedStep!==null)rewards.grantStep(fields,completedStep);
        finish();return;
      }
      render();
      if(completedStep!==null)rewards.grantStep(fields,completedStep);
    }
    function modelAudio(q){
      return q.media?.audio?'<div class="study-audio">'+audio(q.media.audio)+'</div>':
        q.transcript?'<button type="button" class="study-subtle" data-speak>Nghe câu mẫu</button>':'';
    }
    function bank(){
      const q=question();
      if(step().type==='listen_phrase_match')return step().tokens;
      return shuffle([...(q.answer??[]),...(q.distractors??[])],cursor+index+3);
    }
    function deck(){return shuffle(step().pairs.flatMap((p,n)=>p.map(card=>({card,n}))),cursor+2);}
    function renderPrompt(){
      const item=step(), q=question(), t=item.type;
      if(t==='video'){
        const rows=(item.transcript??[]).map(l=>l.time==null?'<p>'+esc(l.text)+'</p>':'<button data-time="'+l.time+'">'+esc(l.text)+'</button>').join('');
        return '<h1>'+esc(lesson.title)+'</h1><div class="study-story"><div data-video>'+video(item.media?.video,{},item.media?.poster)+'</div>'+
          (rows?'<aside class="study-transcript"><h2>Transcript</h2><div>'+rows+'</div></aside>':'')+'</div>';
      }
      if(t==='vocabulary_board'&&item.cards?.length){
        return '<h1>Bỏ túi những từ mới</h1><p>Từ '+(index*5+1)+'–'+Math.min((index+1)*5,item.cards.length)+' / '+item.cards.length+'</p><div class="study-vocab">'+
          item.cards.slice(index*5,index*5+5).map(c=>'<article>'+picture(c.image,c.meaning||c.word)+'<h2>'+esc(c.word)+'</h2><p>'+esc(c.phonetic)+'</p><p>'+esc(c.meaning)+'</p><p>'+esc(c.example)+'</p>'+audio(c.audio)+'</article>').join('')+'</div>';
      }
      if(t==='grammar_board'||t==='text_block'){
        return '<article class="study-reading"><h1>'+esc(item.title)+'</h1>'+
          (item.content??[]).map(line=>'<p>'+esc(line)+'</p>').join('')+
          (item.images??[]).map(x=>picture(x.src||x,x.alt||'Bảng ngữ pháp')).join('')+
          (item.missing?.length?'<p>Thiếu nội dung trong bản trích xuất.</p>':'')+'</article>';
      }
      if(pairTypes.has(t)&&item.pairs?.length){
        const joining = t==='listen_collocation';
        const heading = joining ? 'Nghe và nối cụm từ' : 'Lật thẻ tìm cặp';
        const media = joining ? picture(item.media?.image, 'Hình minh họa', 'study-question-image') + modelAudio(item) : '';
        return '<h1>'+heading+'</h1>'+media+'<p data-pairs>0/'+item.pairs.length+' cặp</p><div class="study-pairs">'+deck().map(({card},i)=>
          '<button data-pair="'+i+'" '+(joining?'':'aria-label="Lật thẻ '+(i+1)+'" ')+'aria-pressed="false"><span aria-hidden="true" '+(joining?'hidden':'')+'>✦</span><span '+(joining?'':'hidden')+'>'+picture(card.image)+esc(card.text)+'</span></button>').join('')+'</div>';
      }
      if(!item.questions?.length||!realAnswer(q))return '<h1>'+esc(item.title)+'</h1><p>Thiếu dữ liệu để kiểm tra bước này.</p>';
      if(spoken.has(t)){
        return '<div class="study-speech"><h1>'+headings[t]+'</h1><p>Bấm mic để ghi âm và nghe lại.</p>'+
          (t==='dubbing'?video(item.media?.video,{start:q.media?.start,end:q.media?.end},item.media?.poster):wolf('cho','study-speech-wolf'))+
          '<p class="study-speech-line">'+esc(q.prompt)+'</p>'+(q.translation?'<p>'+esc(q.translation)+'</p>':'')+modelAudio(q)+
          '<button class="study-subtle" data-record>Bắt đầu nói</button><div role="status" data-recording></div></div>';
      }
      let task='';
      if(choices.has(t))task='<div class="study-options '+(item.layout==='cloud'?'study-cloud':'')+'" role="group" aria-label="Chọn đáp án">'+
        q.options.map((x,i)=>'<div><button class="study-option" aria-pressed="false" data-choice="'+i+'"><span>'+String.fromCharCode(65+i)+'</span>'+picture(x.image,x.text?'':'Hình '+String.fromCharCode(65+i))+esc(x.text)+'</button>'+audio(x.audio)+'</div>').join('')+'</div>';
      if(typed.has(t))task='<label class="study-input">Câu trả lời<input data-answer autocomplete="off" spellcheck="false"></label>';
      if(orderedTypes.has(t))task='<div class="study-tokens" data-target>'+
        (t==='listen_fill_blank'?q.words:q.answer).map((word,i)=>t==='listen_fill_blank'&&!q.blankIndices.includes(i)?'<span>'+esc(word)+'</span>':
          '<button data-slot="'+(t==='listen_fill_blank'?q.blankIndices.indexOf(i):i)+'">___</button>').join(' ')+
        '</div><div class="study-tokens">'+bank().map((word,i)=>'<button data-token="'+i+'">'+esc(word)+'</button>').join('')+'</div>';
      return '<div class="study-exercise"><div class="study-tools">'+
        (q.media?.review?'<button class="study-subtle" data-review>Xem lại video</button>':'')+
        (item.instructions||q.hint?'<button class="study-subtle" data-help aria-label="Xem hướng dẫn">?</button>':'')+
        '</div><h1>'+esc(q.prompt||headings[t]||item.title)+'</h1>'+picture(q.media?.image,'Hình minh họa','study-question-image')+
        modelAudio(q)+task+'<div class="study-review" data-review-video hidden></div></div>';
    }
    function render(){
      const item=step();
      if(testMode)root.dataset.screen='lesson';
      scrollObserver?.disconnect();
      delete root.dataset.state;
      if(academy)root.dataset.kind=item.type;
      const dots=lesson.steps.map((s,i)=>'<button data-stage="'+i+'" '+(i>maxSeen?'disabled ':'')+
        (i===cursor?'aria-current="step" ':'')+'aria-label="'+esc(s.title)+'"></button>');
      const progress=100*(targets.length ? targetIndex/targets.length : (cursor+index/count(item))/lesson.steps.length);
      const q=question();
      const title=targets.length?'Ôn câu sai · '+(targetIndex+1)+'/'+targets.length:item.title;
      const academyBody = view?.academyPrompt({
        item,q,index,count:count(item),esc,picture,video,sound,bank:ordering(item.type)?bank():[],
        deck:pairTypes.has(item.type)&&item.pairs?.length?deck():[],pair:pairTypes.has(item.type)&&item.pairs?.length,
        choice:choices.has(item.type),typed:textInput(item.type),ordered:ordering(item.type),spoken:spoken.has(item.type),
        hasAnswer:assessable(),recording,scenes:()=>view.sceneTabs(index,count(item),sceneAudio.size)
      });
      const academyHtml = view?.academyFrame({
        label:journey.routes[fields.map].area+' · Unit '+fields.unit+' · Bài '+fields.lesson,
        title,href:esc(mapUrl.href),progress,dots:targets.length?[]:dots,
        count:lesson.steps.length,body:academyBody,locked:assessable()&&!recording,esc,
        action:item.type==='video'?'Luyện tập':item.type==='vocabulary_board'&&index+1<count(item)?'5 từ tiếp theo':
          spoken.has(item.type)||pairTypes.has(item.type)||item.type==='listen_phrase_match'?'Hoàn thành để tiếp tục':
          assessable()?'Kiểm tra':'Tiếp tục'
      });
      root.innerHTML=(academyHtml??`<header class="study-header"><a href="${esc(mapUrl.href)}" data-study-exit aria-label="Thoát bài học">×</a>
        <div class="study-header-meta"><p>${esc(journey.routes[fields.map].area)} · Unit ${fields.unit} · Bài ${fields.lesson}</p><span class="reward-counter" data-star-count><span aria-hidden="true">★</span><b></b></span></div>
        <nav aria-label="Các mốc của bài học"><span>${targets.length?'Ôn câu sai · '+(targetIndex+1)+'/'+targets.length:esc(item.title)}</span><div class="study-progress" style="--progress:${progress}%"><progress max="100" value="${progress}" aria-label="Tiến độ bài học"></progress>${wolf('cho','study-progress-wolf')}</div>${targets.length?'':`<div class="study-dots">${dots.join('')}</div>`}</nav></header>
        <section class="study-stage ${item.type==='video'?'study-wide':''}">${renderPrompt()}</section>
        <footer class="study-footer" data-lesson-footer><div><div class="study-feedback-copy"><img data-feedback-wolf alt="" hidden><p data-feedback role="status"></p></div><div class="study-footer-actions">
        <button class="study-secondary" data-retry hidden>Làm lại</button><button class="study-primary" data-next ${assessable()?'disabled':''}>${assessable()?'Kiểm tra':item.type==='video'?'Luyện tập':'Tiếp tục'}</button></div></div></footer>`)+`
        <dialog class="study-help study-exit" aria-labelledby="study-exit-title"><h2 id="study-exit-title">Thoát bài?</h2>
        <p>Tiến độ bài này sẽ chưa được lưu.</p><div class="study-result-actions"><button type="button" class="study-secondary" data-track="lesson_exit_cancel" autofocus>Ở lại</button><a class="study-primary" data-track="lesson_exit_confirm" href="${esc(mapUrl.href)}">Thoát</a></div></dialog>
        <dialog class="study-help"><form method="dialog"><button aria-label="Đóng">×</button></form><h2>Hướng dẫn</h2><p>${esc(item.instructions||question().hint||'Hãy hoàn thành phần luyện tập.')}</p></dialog>`;
      if (academy) {
        scrollObserver = new ResizeObserver(()=>view.sizeAcademy(root));
        scrollObserver.observe(root);
        root.querySelectorAll('.head,.anchors,.player,.content-scroll').forEach(el=>scrollObserver.observe(el));
        view.sizeAcademy(root);
      }
      persist();
      rewards.refreshCounters();
      query('.study-exit').addEventListener('cancel',()=>track('lesson_exit_cancel',fields));
      track('web_lesson_step_view',{...fields,step:item.index,type:item.type,question:index+1});
      tester?.update(cursor,assessable());
    }
    function updateCheck(){
      const item=step(), t=item.type, q=question(), next=query('[data-next]');
      if(choices.has(t)){
        next.disabled=!picks.length;
        if(query('[data-selection-count]'))query('[data-selection-count]').textContent='Đã chọn '+picks.length+' từ';
      }else if(textInput(t))next.disabled=[...root.querySelectorAll('[data-answer]')].some(el=>!el.value.trim());
      else if(ordering(t)){
        next.disabled=picks.length!==q.answer.length;
        root.querySelectorAll('[data-slot]').forEach((el,i)=>el.textContent=bank()[picks[i]]??'___');
      }else if(spoken.has(t))next.disabled=!recording;
      else if(pairTypes.has(t))next.disabled=matched.size!==item.pairs.length*2;
    }
    function check(previewResult){
      const item=step(),t=item.type,q=question();
      let correct=true;
      if(choices.has(t))correct=picks.length===q.answer.length&&picks.every(i=>q.answer.includes(i));
      else if(textInput(t)){
        const entries=[...root.querySelectorAll('[data-answer]')].map(el=>el.value);
        correct=t==='listen_fill_blank'?same(entries,q.answer):q.answer.some(answer=>normalize(answer)===normalize(entries[0]));
      }else if(ordering(t))correct=same(picks.map(i=>bank()[i]),q.answer);
      correct=previewResult??correct;
      const sim=spoken.has(t);
      const name=cursor+':'+index;
      const ratio=sim ? .8 : Number(correct), definition=definitions[name];
      scores[name]=Math.max(Number(scores[name])||0,(q.points||1)*ratio);
      if(definition&&!testMode){
        answers[name]=ratio;
        recorded=Promise.resolve(learning.submit(fields,name,definition.skill,definition.raw*25/maxScore,ratio));
      }
      persist();
      checked=true;
      const result=correct?'correct':'wrong', messages=cheers[result];
      const academyMessage=correct?'Đúng rồi! Giỏi lắm!':'Chưa đúng rồi! Em có thể thử lại hoặc tiếp tục.';
      const feedback=query('[data-feedback]');
      feedback.textContent=sim&&previewResult===undefined?'Đã ghi âm · Điểm mô phỏng 80%':academy?academyMessage:messages[Math.floor(Math.random()*messages.length)];
      if (academy) {
        if (!correct) feedback.innerHTML='Chưa đúng rồi! <small>Em có thể thử lại hoặc tiếp tục.</small>';
        root.dataset.state=result;
        query('[data-lesson-footer]').classList.add('result');
        query('.wolf-space').hidden=false;
        const mascot=query('[data-feedback-wolf]');
        mascot.src='../assets/rewards/soi-mac-dinh/'+(correct?'dung':'sai')+'@2x.webp';
        mascot.hidden=false;
        mascot.alt=correct?'Sói vui':'Sói buồn';
        view.sizeAcademy(root);
      } else {
        const feedbackWolf=query('[data-feedback-wolf]');
        feedbackWolf.src='../assets/'+journey.mascot(correct?'dung':'sai');
        feedbackWolf.hidden=false;
      }
      query('[data-lesson-footer]').dataset.result=result;
      query('[data-retry]').hidden=correct;
      query('[data-next]').textContent='Tiếp tục';
      root.querySelectorAll('[data-choice],[data-token],[data-slot],[data-pair],[data-answer],[data-record]').forEach(el=>el.disabled=true);
      track('web_lesson_answer',{...fields,step:item.index,type:t,question:index+1,correct,...(sim?{simulated:true}:{})});
    }
    function jumpToTestStep(to,questionIndex=0){
      clear();
      cursor=within(to,lesson.steps.length-1);
      maxSeen=lesson.steps.length-1;
      index=within(questionIndex,count(step())-1);
      finishing=false;
      render();
    }
    function previewAnswer(correct){
      if(finishing||!assessable())return;
      clear();
      render();
      const t=step().type,q=question();
      if(choices.has(t)){
        const wrong=q.options.findIndex((_,i)=>!q.answer.includes(i));
        const selection=correct?q.answer:wrong>=0?[wrong]:q.answer.slice(0,-1);
        selection.forEach(i=>query('[data-choice="'+i+'"]').click());
      }else if(textInput(t)){
        root.querySelectorAll('[data-answer]').forEach((el,i)=>el.value=correct?q.answer[i]:'…');
      }else if(ordering(t)){
        const words=[...bank()];
        const chosen=q.answer.map(word=>{
          const token=words.findIndex(value=>value===word);
          words[token]=null;
          return token;
        });
        if(!correct){
          const other=words.findIndex(word=>word!==null);
          if(other>=0)chosen[0]=other;
          else if(chosen.length>1)chosen.reverse();
        }
        chosen.forEach(i=>{
          const token=query('[data-token="'+i+'"]');
          token.click();
          token.dataset.testPick='';
        });
        root.querySelectorAll('[data-slot]').forEach(slot=>{slot.dataset.testPick='';});
      }else if(spoken.has(t)){
        query('.rec').classList.add('recorded');
        query('[data-recording]').textContent='Bản thu minh họa';
        query('[data-record-actions]').hidden=false;
        query('[data-replay]').disabled=true;
        if(query('[data-scene-status]'))query('[data-scene-status]').textContent='Đã thu 1/'+count(step())+' cảnh';
      }else if(pairTypes.has(t)){
        const cards=deck();
        if(correct)step().pairs.forEach((_,n)=>cards.forEach((card,i)=>{
          if(card.n===n)flip(i,query('[data-pair="'+i+'"]'));
        }));
        else [0,cards.findIndex(card=>card.n!==cards[0].n)].filter(i=>i>=0).forEach(i=>{
          const card=query('[data-pair="'+i+'"]');
          card.setAttribute('aria-pressed','true');
          card.firstElementChild.hidden=true;
          card.lastElementChild.hidden=false;
        });
      }
      const next=query('[data-next]');
      next.disabled=false;
      check(correct);
    }
    async function record(button){
      const status=query('[data-recording]');
      if(recorder?.state==='recording'){
        recorder.stop();
        if(academy){button.disabled=true;clearInterval(clock);}
        else button.textContent='Bắt đầu nói';
        return;
      }
      if(micPending)return;
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent='Trình duyệt chưa hỗ trợ ghi âm.';return;}
      const version=generation;
      micPending=true;
      try {
        const input=await navigator.mediaDevices.getUserMedia({audio:true});
        if(version!==generation){input.getTracks().forEach(track=>track.stop());return;}
        stream=input;
        if(recording){ URL.revokeObjectURL(recording);sceneAudio.delete(index); }
        recording=null;status.textContent='';updateCheck();
        const current=new MediaRecorder(input), chunks=[];
        recorder=current;
        current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        current.onstop=()=>{
          input.getTracks().forEach(track=>track.stop());
          if(version!==generation)return;
          clearInterval(clock);
          if(academy)button.disabled=false;
          if(!chunks.length){status.textContent='Chưa ghi được âm thanh. Hãy thử lại.';return;}
          recording=URL.createObjectURL(new Blob(chunks,{type:current.mimeType}));
          if(academy){
            sceneAudio.set(index,recording);
            render();
          }else{status.innerHTML=audio(recording);updateCheck();}
        };
        current.start();
        if(academy){
          button.setAttribute('aria-label','Dừng ghi âm');
          query('.rec-instruction').textContent='Bấm mic để dừng ghi âm';
          const started=performance.now();
          clock=setInterval(()=>{
            const timer=query('[data-clock]');
            if(timer)timer.textContent=timestamp((performance.now()-started)/1000).padStart(5,'0');
          },250);
        }else button.textContent='Dừng ghi âm';
      }catch{if(version===generation)status.textContent='Chưa thể dùng mic. Kiểm tra quyền rồi thử lại.';}
      finally{if(version===generation)micPending=false;}
    }
    function timestamp(total){
      const seconds=Math.floor(total);
      return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    }
    function playAudio(player, status){
      root.querySelectorAll('audio').forEach(other=>{if(other!==player)other.pause();});
      if(status)status.textContent='';
      player.play().catch(()=>{if(status)status.textContent='Không phát được âm thanh.';});
    }
    function flip(id,button){
      if(pairBusy||picks.includes(id)||matched.has(id))return;
      const reveal=(node,on)=>{node.setAttribute('aria-pressed',on);if(step().type!=='listen_collocation'){node.firstElementChild.hidden=on;node.lastElementChild.hidden=!on;}};
      reveal(button,true);picks.push(id);
      if(picks.length<2)return;
      const [a,b]=picks;
      picks=[];const cards=deck();
      if(cards[a].n===cards[b].n){
        matched.add(a);matched.add(b);
        query('[data-pair="'+a+'"]').disabled=true;button.disabled=true;
        query('[data-pairs]').textContent=matched.size/2+'/'+step().pairs.length+' cặp';
        updateCheck();
      }else{
        const version=generation;pairBusy=true;
        setTimeout(()=>{if(version!==generation)return;reveal(query('[data-pair="'+a+'"]'),false);reveal(button,false);pairBusy=false;},600);
      }
    }
    root.addEventListener('input',e=>{
      if(e.target.matches('[data-answer]'))updateCheck();
      if(e.target.matches('.study-sound input')) {
        const player=e.target.closest('.study-sound').querySelector('audio');
        if(Number.isFinite(player.duration))player.currentTime=player.duration*Number(e.target.value)/100;
      }
    });
    for(const event of ['play','pause','ended','loadedmetadata','timeupdate','error']) {
      root.addEventListener(event,e=>{
        if(!e.target.matches('audio'))return;
        const player=e.target, panel=player.closest('.study-sound');
        if(!panel)return;
        const slider=panel.querySelector('input');
        panel.classList.toggle('is-playing',!player.paused);
        panel.querySelector('button').setAttribute('aria-label',player.paused?'Phát âm thanh':'Tạm dừng âm thanh');
        slider.disabled=!Number.isFinite(player.duration)||player.duration<=0;
        if(!slider.disabled)slider.value=100*player.currentTime/player.duration;
        if(academy){
          const time=panel.querySelector('[data-audio-time]');
          time.textContent=timestamp(player.currentTime)+(slider.disabled?'':' / '+timestamp(player.duration));
          panel.querySelector('[data-audio-skip]').hidden=slider.disabled||player.duration<10;
        }
        if(event==='error')panel.querySelector('small').textContent='Không tải được âm thanh.';
      },true);
    }
    root.addEventListener('click',e=>{
      const link=e.target.closest('a');
      if(link?.matches('[data-study-exit]')){e.preventDefault();query('.study-exit').showModal();}
      if(!testMode&&link?.matches('[data-track=lesson_exit_confirm]')){track('lesson_exit_confirm',fields);journey.write(key,'');}
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset,q=question();
      if(d.track==='lesson_exit_cancel'){track('lesson_exit_cancel',fields);query('.study-exit').close();}
      else if(d.play!==undefined){
        const panel=b.closest('.study-sound'), player=panel.querySelector('audio');
        if(player.paused)playAudio(player,panel.querySelector('small'));
        else player.pause();
      }else if(d.speed!==undefined||d.audioShortcut!==undefined){
        const panel=b.closest('.player')??query('.player');
        if(!panel)return;
        const player=panel.querySelector('audio'), speed=Number(d.speed??d.audioShortcut);
        player.playbackRate=speed;
        panel.querySelectorAll('[data-speed]').forEach(option=>{
          if(Number(option.dataset.speed)===speed)option.setAttribute('aria-current','true');
          else option.removeAttribute('aria-current');
        });
        if(d.audioShortcut!==undefined){player.currentTime=0;playAudio(player,panel.querySelector('small'));}
      }else if(d.seek!==undefined){
        const player=b.closest('.player').querySelector('audio');
        if(Number.isFinite(player.duration))player.currentTime=Math.max(0,Math.min(player.duration,player.currentTime+Number(d.seek)));
      }else if(d.voiceSample!==undefined){
        const player=query('.voice-sample');
        if(player.paused)playAudio(player,query('[data-recording]'));
        else player.pause();
      }else if(d.dictMode!==undefined){
        root.querySelectorAll('[data-dict-mode]').forEach(option=>option.setAttribute('aria-pressed',String(option===b)));
        query('[data-dict-hint]').hidden=d.dictMode==='advanced';
      }else if(d.dictHint!==undefined&&!checked){
        const answer=query('[data-answer]');
        const expected=q.answer[0].split(/\s+/);
        const words=answer.value.trim().split(/\s+/).filter(Boolean);
        if(words.length<expected.length)answer.value=expected.slice(0,words.length+1).join(' ')+' ';
        updateCheck();
      }else if(d.vocabPrev!==undefined){
        clear();index=Math.max(0,index-1);render();
      }else if(d.scene!==undefined){
        if(targets.length||Number(d.scene)===index)return;
        clear(true);
        index=within(Number(d.scene),count(step())-1);
        recording=sceneAudio.get(index);
        render();
      }else if(d.replay!==undefined){
        const player=query('[data-recording] audio');
        if(player){player.currentTime=0;playAudio(player,query('[data-recording] small'));}
      }else if(d.rerecord!==undefined){
        if(checked)return;
        if(recording)URL.revokeObjectURL(recording);
        sceneAudio.delete(index);
        recording=null;
        render();
      }
      else if(d.stage!==undefined){clear();cursor=Number(d.stage);index=0;render();}
      else if(d.next!==undefined){if(!assessable()||checked)next();else check();}
      else if(d.retry!==undefined){clear(academy&&spoken.has(step().type));recording=sceneAudio.get(index);render();}
      else if(d.choice!==undefined){
        const i=Number(d.choice);
        picks=step().type==='listen_choose_multi'?(picks.includes(i)?picks.filter(x=>x!==i):[...picks,i]):[i];
        root.querySelectorAll('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',picks.includes(Number(el.dataset.choice))));updateCheck();
      }else if(d.token!==undefined){
        if(picks.length<q.answer.length){picks.push(Number(d.token));b.disabled=true;updateCheck();}
      }else if(d.slot!==undefined){
        const [i]=picks.splice(Number(d.slot),1);
        if(i!==undefined)query('[data-token="'+i+'"]').disabled=false;
        updateCheck();
      }else if(d.pair!==undefined)flip(Number(d.pair),b);
      else if(d.lessonVideo!==undefined){
        b.closest('.poster').innerHTML=video(d.videoUrl,{
          start:d.videoStart===''?undefined:Number(d.videoStart),end:d.videoEnd===''?undefined:Number(d.videoEnd),autoplay:true
        });
      }else if(d.time!==undefined)query('[data-video]').innerHTML=video(step().media?.video,{start:Number(d.time),autoplay:true});
      else if(d.review!==undefined){
        const holder=query('[data-review-video]');holder.hidden=!holder.hidden;
        if(academy){
          b.setAttribute('aria-expanded',String(!holder.hidden));
          holder.firstElementChild.innerHTML=holder.hidden?'':'<div class="poster">'+video(q.media.review,{start:q.media.start,end:q.media.end,autoplay:true})+'</div>';
          view.sizeAcademy(root);
        }else holder.innerHTML=holder.hidden?'':video(q.media.review,{start:q.media.start,end:q.media.end,autoplay:true});
      }else if(d.help!==undefined)query('.study-help').showModal();
      else if(d.speechRate!==undefined){
        speechRate=Number(d.speechRate);
        root.querySelectorAll('[data-speech-rate]').forEach(option=>{
          if(option===b)option.setAttribute('aria-current','true');
          else option.removeAttribute('aria-current');
        });
      }else if(d.speak!==undefined&&(q.transcript||step().transcript)&&window.speechSynthesis){
        const utterance=new SpeechSynthesisUtterance(q.transcript||step().transcript);utterance.lang='en-GB';
        utterance.rate=speechRate;
        window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
      }else if(d.record!==undefined)record(b);
    });
    root.addEventListener('scroll', event=>{
      if(event.target.matches('.content-scroll'))event.target.parentElement.toggleAttribute('data-scroll',
        event.target.scrollHeight-event.target.clientHeight-event.target.scrollTop>1);
    },true);
    window.addEventListener('pagehide',()=>clear());
    if(testMode){
      const { mountTestPanel } = await import('./lesson-test.js');
      tester=mountTestPanel({root,fields,lesson,jumpToTestStep,previewAnswer});
      const params=new URLSearchParams(location.search);
      jumpToTestStep(Number(params.get('buoc'))-1,Number(params.get('cau'))-1);
      return;
    }
    render();
    rewards.showPending();
  }
  window.ELandLessonPlayer={mount};
})();
