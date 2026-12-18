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
  const audio = src => src ? '<audio controls preload="none" src="'+esc(src)+'"></audio>' : '';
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

  async function mount({journey,fields,mapUrl,showFallback,testMode=false}) {
    const root=document.querySelector('[data-study]');
    if(!root||!root.hidden)return;
    root.hidden=false;
    const academy=fields.map==='pre-a1';
    const ui=academy?await import('./academy-lesson.js'):null;
    const statuses=new Map();
    const camera=ui?.createStudioCamera(root);
    const bindStudioVideo=academy?(await import('./studio-video.js')).bindStudioVideo:null;
    const track=(name,data)=>{if(!testMode)journey.track(name,data);};
    const companion=document.querySelector('.lesson-companion');
    const key='eland:lesson-play:v1:'+fields.map+':'+fields.unit+':'+fields.lesson;
    let lesson;
    try {
      root.innerHTML='<p class="study-empty" role="status">Đang tải bài học…</p>';
      if(testMode&&fields.unit>3){
        const {academySamples}=await import('./academy-samples.js');
        lesson=academySamples.find(sample=>sample.unit===fields.unit&&sample.lesson===fields.lesson);
      } else {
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
    const pose=name=>{if(journey.hasBasicSkin())companion.src='../assets/'+journey.mascot(name);};
    companion.hidden=!journey.hasBasicSkin();
    pose('cho');
    document.body.append(companion);
    let saved;
    try{if(!testMode)saved=JSON.parse(journey.read(key));}catch{}
    const within=(value,max)=>Math.max(0,Math.min(Number.isInteger(value)?value:0,max));
    let cursor=within(saved?.cursor,lesson.steps.length-1);
    if(testMode)cursor=within(Number(new URLSearchParams(location.search).get('buoc'))-1,lesson.steps.length-1);
    let maxSeen=within(Math.max(cursor,saved?.maxSeen||0),lesson.steps.length-1);
    let index=within(testMode?Number(new URLSearchParams(location.search).get('cau'))-1:saved?.index,count(lesson.steps[cursor])-1);
    let scores=saved?.scores && typeof saved.scores==='object'?saved.scores:{};
    let testPanel;
    let picks=[], matched=new Set(), checked=false, pairBusy=false;
    let generation=0, micPending=false, recorder, stream, recording, recordTimer;
    let studioVideo, takePreparation;
    const step=()=>lesson.steps[cursor];
    const question=()=>step().questions?.[index]??{};
    const query=selector=>root.querySelector(selector);
    const persist=()=>{if(!testMode)journey.write(key,JSON.stringify({cursor,maxSeen,index,scores}));};
    const realAnswer=q=>!q.missing?.some(x=>['answer','options','interaction','pairs'].includes(x.field));
    function count(item){
      return item.type==='vocabulary_board'?Math.max(1,Math.ceil((item.cards?.length??0)/5)):Math.max(1,item.questions?.length??0);
    }
    const academyTyped=t=>academy&&(t==='listen_fill_blank'||typed.has(t));
    const ordering=t=>t==='listen_phrase_match'||(orderedTypes.has(t)&&!academyTyped(t));
    function assessable(){
      const s=step(), t=s.type;
      if(pairTypes.has(t))return Boolean(s.pairs?.length);
      return Boolean(s.questions?.length&&realAnswer(question())&&(choices.has(t)||typed.has(t)||spoken.has(t)||ordering(t)||academyTyped(t)));
    }
    function clear(){
      generation++;
      micPending=false;
      takePreparation?.abort();takePreparation=null;
      studioVideo?.destroy();studioVideo=null;
      clearInterval(recordTimer);
      if(recorder?.state==='recording')recorder.stop();
      stream?.getTracks().forEach(track=>track.stop()); stream=null; recorder=null;
      if(recording) URL.revokeObjectURL(recording); recording=null;
      window.speechSynthesis?.cancel();
      root.querySelectorAll('audio,video').forEach(el=>el.pause());
      picks=[]; matched=new Set(); checked=false; pairBusy=false;
    }
    function finish(){
      const score=Math.round(Object.values(scores).reduce((a,b)=>a+Number(b||0),0)*100)/100;
      if(!testMode){
        journey.completeLesson(fields.map,fields.unit,fields.lesson);
        track('web_lesson_complete',{...fields,score});
        journey.write(key,'');
      }
      root.dataset.screen='lesson_complete';
      pose('xong-bai');
      root.innerHTML='<section class="study-empty"><h1>Hoàn thành bài học!</h1><p>'+esc(lesson.unitTitle)+' · '+esc(lesson.title)+'</p><p>Điểm luyện tập <strong>'+score+'</strong></p><a class="study-primary" data-track="lesson_complete_back_map" href="'+esc(mapUrl.href)+'">Về bản đồ</a></section>';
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
      camera?.sync();
      query('a').focus();
    }
    function next(){
      if(academy&&!assessable())statuses.set(cursor+':'+index,true);
      if(academy&&Array.from({length:count(step())},(_,i)=>statuses.has(cursor+':'+i)).every(Boolean))statuses.set(cursor+':done',true);
      clear();
      if(index+1<count(step()))index++;
      else if(cursor+1<lesson.steps.length){cursor++;index=0;maxSeen=Math.max(maxSeen,cursor);}
      else{finish();return;}
      render();
    }
    function modelAudio(q){
      return q.media?.audio?'<div class="study-audio">'+audio(q.media.audio)+'</div>':
        q.transcript?'<button type="button" class="study-subtle" data-speak>Nghe câu mẫu</button>':'';
    }
    function bank(){
      const q=question();
      return shuffle(step().type==='listen_phrase_match'?step().tokens:[...(q.answer??[]),...(q.distractors??[])],cursor+index+3);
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
          (t==='dubbing'?video(item.media?.video,{start:q.media?.start,end:q.media?.end},item.media?.poster):picture('../assets/'+journey.mascot('chao'),'Sói đồng hành','study-speech-wolf'))+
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
      pose('cho');
      const item=step();
      if(academy){
        companion.hidden=true;
        root.classList.add('academy-study');
        root.dataset.academyLesson=fields.lesson;
        const q=question(), t=item.type;
        if(!document.getElementById('academy-lesson-style')){
          const link=document.createElement('link');link.id='academy-lesson-style';link.rel='stylesheet';link.href='./academy-lesson.css';document.head.append(link);
        }
        const body=ui.academyPrompt({item,q,index,count:count(item),esc,picture,video,
          sound:src=>src?ui.compactAudio(src,esc):'',bank:ordering(t)?bank():[],deck:pairTypes.has(t)&&item.pairs?.length?deck():[],
          pair:pairTypes.has(t)&&item.pairs?.length,choice:choices.has(t),typed:academyTyped(t),ordered:ordering(t),
          spoken:spoken.has(t),recording,hasAnswer:assessable(),scenes:()=>ui.sceneTabs(index,count(item))});
        root.innerHTML=ui.academyFrame({fields,lesson,cursor,index,href:esc(mapUrl.href),statuses,body,esc,
          locked:assessable(),action:t==='vocabulary_board'&&index+1<count(item)?'5 từ tiếp theo':spoken.has(t)?'Hoàn thành':assessable()?'Kiểm tra':t==='video'?'Luyện tập':'Tiếp tục'})+
          '<dialog class="study-help"><form method="dialog"><button aria-label="Đóng">×</button></form><h2>Hướng dẫn</h2><p>'+esc(item.instructions||q.hint||'Hãy hoàn thành phần luyện tập.')+'</p></dialog>';
        ui.bindAcademyMedia(root);
        camera.sync();
        studioVideo=bindStudioVideo(root);
        testPanel?.update(cursor,assessable());
        persist();
        track('web_lesson_step_view',{...fields,step:item.index,type:item.type,question:index+1});
        return;
      }
      const dots=lesson.steps.map((s,i)=>'<button data-stage="'+i+'" '+(i>maxSeen?'disabled ':'')+
        (i===cursor?'aria-current="step" ':'')+'aria-label="'+esc(s.title)+'"></button>').join('');
      root.innerHTML=`<header class="study-header"><a href="${esc(mapUrl.href)}" aria-label="Rời bài học">×</a><p>Unit ${fields.unit} · Lesson ${fields.lesson}</p>
        <nav aria-label="Các mốc của bài học"><span>${esc(item.title)}</span><div class="study-progress"><progress max="100" value="${100*(cursor+index/count(item))/lesson.steps.length}" aria-label="Tiến độ bài học"></progress><div class="study-dots">${dots}</div></div></nav></header>
        <section class="study-stage ${item.type==='video'?'study-wide':''}">${renderPrompt()}</section>
        <footer class="study-footer"><div><p data-feedback role="status"></p><div>
        <button class="study-secondary" data-retry hidden>Làm lại</button><button class="study-primary" data-next ${assessable()?'disabled':''}>${assessable()?'Kiểm tra':item.type==='video'?'Luyện tập':'Tiếp tục'}</button></div></div></footer>
        <dialog class="study-help"><form method="dialog"><button aria-label="Đóng">×</button></form><h2>Hướng dẫn</h2><p>${esc(item.instructions||question().hint||'Hãy hoàn thành phần luyện tập.')}</p></dialog>`;
      persist();
      track('web_lesson_step_view',{...fields,step:item.index,type:item.type,question:index+1});
    }
    function updateCheck(){
      const item=step(), t=item.type, q=question(), next=query('[data-next]');
      if(choices.has(t))next.disabled=!picks.length;
      else if(academyTyped(t)||typed.has(t))next.disabled=[...root.querySelectorAll('[data-answer]')].some(el=>!el.value.trim());
      else if(ordering(t)){
        next.disabled=picks.length!==q.answer.length;
        query('[data-target]')?.toggleAttribute('data-filled',picks.length>0);
        root.querySelectorAll('[data-slot]').forEach((el,i)=>el.textContent=bank()[picks[i]]??'___');
      }else if(spoken.has(t))next.disabled=!recording;
      else if(pairTypes.has(t))next.disabled=matched.size!==item.pairs.length*2;
    }
    function check(preview){
      const item=step(),t=item.type,q=question();
      let correct=true;
      if(choices.has(t))correct=picks.length===q.answer.length&&picks.every(i=>q.answer.includes(i));
      else if(academy&&t==='listen_fill_blank')correct=same([...root.querySelectorAll('[data-answer]')].map(el=>el.value),q.answer);
      else if(typed.has(t))correct=q.answer.some(answer=>normalize(answer)===normalize(query('[data-answer]').value));
      else if(ordering(t))correct=same(picks.map(i=>bank()[i]),q.answer);
      const sim=spoken.has(t);
      if(testMode&&typeof preview==='boolean')correct=preview;
      if(academy)statuses.set(cursor+':'+index,correct);
      const name=cursor+':'+index;
      scores[name]=Math.max(Number(scores[name])||0,(q.points||1)*(sim?.8:Number(correct)));
      persist();
      checked=true;
      query('[data-feedback]').textContent=sim?'Đã ghi âm · Điểm mô phỏng 80%':correct?'Đúng rồi! Giỏi lắm!':'Chưa đúng rồi! Em có thể thử lại hoặc tiếp tục.';
      query('.study-footer').dataset.result=correct?'correct':'wrong';
      if(academy){
        query('[data-feedback]').textContent=correct?'Đúng rồi!':'Chưa đúng rồi!';
        query('[data-feedback-detail]').textContent=sim?'Phản hồi mô phỏng':correct?'Em làm tốt lắm!':'Thử lại nhé!';
        const result=correct?'dung':'sai';
        const wolf=query('[data-feedback-wolf]');
        wolf.querySelector('img').src='../assets/academy/wolf-'+result+'.webp';
        wolf.querySelector('source').srcset='../assets/academy/wolf-seated-'+result+'.webp';
        wolf.hidden=false;
        if(correct){query('[data-retry]').classList.add('academy-review-answer');query('[data-retry]').textContent='Xem lại';}
      }
      pose(sim||correct?'dung':'sai');
      query('[data-retry]').hidden=correct&&!academy;
      query('[data-next]').textContent='Tiếp tục';
      root.querySelectorAll('[data-choice],[data-token],[data-slot],[data-pair],[data-answer],[data-record]').forEach(el=>el.disabled=true);
      track('web_lesson_answer',{...fields,step:item.index,type:t,question:index+1,correct,...(sim?{simulated:true}:{})});
    }
    async function record(button){
      const status=query('[data-recording]');
      const studio=button.closest('.studio');
      const studioActions=studio?.querySelectorAll('[data-record-actions] button');
      const showTakeState=(state, label)=>{
        if(!studio)return;
        studio.dataset.takeState=state;
        studio.querySelector('[data-take-status]').textContent=label;
        button.querySelector('[data-record-label]').textContent=state==='recording'?'Dừng thu':state==='countdown'?'Hủy đếm ngược':'Bắt đầu thu';
      };
      if(takePreparation){takePreparation.abort();return;}
      if(recorder?.state==='recording'){
        studioVideo?.pause();
        recorder.stop();
        if(studio)button.disabled=true;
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
        if(studioVideo){
          const preparation=new AbortController();
          takePreparation=preparation;
          showTakeState('countdown','Chuẩn bị thu');
          studioActions.forEach(control=>{control.disabled=true;});
          status.querySelector('audio')?.pause();
          query('.voice-sample')?.pause();
          window.speechSynthesis?.cancel();
          try {
            await studioVideo.prepare(preparation.signal);
          } catch {
            input.getTracks().forEach(track=>track.stop());
            if(version!==generation)return;
            studioVideo.pause();
            studioActions.forEach(control=>{control.disabled=!recording;});
            showTakeState(recording?'recorded':'ready',recording?'Đã thu xong':'Sẵn sàng');
            if(!preparation.signal.aborted)studio.querySelector('[data-take-status]').textContent='Video chưa phát được';
            return;
          } finally {
            if(takePreparation===preparation)takePreparation=null;
          }
          if(version!==generation)return;
        }
        if(recording)URL.revokeObjectURL(recording);
        recording=null;status.textContent='';updateCheck();
        const current=new MediaRecorder(input), chunks=[];
        recorder=current;
        current.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        current.onstop=()=>{
          input.getTracks().forEach(track=>track.stop());
          if(version!==generation)return;
          clearInterval(recordTimer);
          if(studio)button.disabled=false;
          if(!chunks.length){
            showTakeState('ready','Sẵn sàng');
            status.textContent='Chưa ghi được âm thanh. Hãy thử lại.';
            return;
          }
          showTakeState('recorded','Đã thu xong');
          recording=URL.createObjectURL(new Blob(chunks,{type:current.mimeType}));
          status.innerHTML=audio(recording);const controls=query('[data-record-actions]');if(controls)controls.querySelectorAll('button').forEach(el=>el.disabled=false);updateCheck();
        };
        current.start();
        const clock=query('[data-clock]'), start=performance.now();
        if(studio){
          showTakeState('recording','Đang thu');
          clock.textContent='00:00';
        }
        if(clock)recordTimer=setInterval(()=>{const seconds=Math.floor((performance.now()-start)/1000);clock.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');},250);
        if(!studio)button.textContent='Dừng ghi âm';
      }catch{
        if(version===generation){
          stream?.getTracks().forEach(track=>track.stop());
          studioVideo?.pause();
          showTakeState(recording?'recorded':'ready',recording?'Đã thu xong':'Sẵn sàng');
          status.textContent='Chưa thể dùng mic. Kiểm tra quyền rồi thử lại.';
        }
      }
      finally{if(version===generation)micPending=false;}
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
    root.addEventListener('input',e=>{if(e.target.matches('[data-answer]'))updateCheck();});
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset,q=question();
      if(d.stage!==undefined){
        const chosen=Number(d.stage);
        if(!academy){clear();cursor=chosen;index=0;render();}
        else ui.openStage(root,chosen,lesson.steps[chosen],cursor,index,count(lesson.steps[chosen]),statuses,esc,b,questionIndex=>{
          if(!testMode&&(chosen>maxSeen||(chosen===cursor&&questionIndex>index&&!statuses.has(chosen+':'+questionIndex))))return;
          clear();cursor=chosen;index=questionIndex;render();
        });
      }
      else if(d.scene!==undefined&&b.closest('.studio-scenes')){
        const selected=Number(d.scene);
        if(selected===index)return;
        clear();index=selected;render();
        const focus=d.sceneNav?'[data-scene-nav="'+d.sceneNav+'"]':'.scene-viewport [aria-current]';
        query(focus)?.focus({preventScroll:true});
      }
      else if(d.scene!==undefined||d.vocabPrev!==undefined||d.vocabNext!==undefined){clear();index=within(d.scene!==undefined?Number(d.scene):index+(d.vocabPrev!==undefined?-1:1),count(step())-1);render();}
      else if(d.report!==undefined){query('.academy-report-panel').showModal();}
      else if(d.lessonVideo!==undefined){
        if(studioVideo)studioVideo.preview();
        else b.closest('.poster').innerHTML=video(d.videoUrl,{start:d.videoStart?Number(d.videoStart):null,end:d.videoEnd?Number(d.videoEnd):null,autoplay:true});
      }
      else if(d.voiceWords!==undefined&&window.speechSynthesis){
        window.speechSynthesis.cancel();
        const text=String(q.transcript??q.prompt??'').trim();
        if(text){const utterance=new SpeechSynthesisUtterance(text.split(/\s+/).join(' ... '));utterance.lang='en-GB';window.speechSynthesis.speak(utterance);}
      }
      else if(d.voiceSample!==undefined){b.parentElement.querySelector('audio')?.play().catch(()=>{});}
      else if(d.replay!==undefined){query('[data-recording] audio')?.play().catch(()=>{});}
      else if(d.rerecord!==undefined){record(query('[data-record]'));}
      else if(d.dictHint!==undefined&&q.answer?.[0]){const field=query('[data-answer]');field.placeholder=q.answer[0].split(' ')[0]+'…';b.disabled=true;}
      else if(d.dictMode!==undefined){root.querySelectorAll('[data-dict-mode]').forEach(el=>el.setAttribute('aria-pressed',el===b));const hint=query('[data-dict-hint]');if(hint)hint.hidden=d.dictMode==='advanced';}
      else if(d.next!==undefined){if(!assessable()||checked)next();else check();}
      else if(d.retry!==undefined){clear();render();}
      else if(d.choice!==undefined){
        const i=Number(d.choice);
        picks=step().type==='listen_choose_multi'?(picks.includes(i)?picks.filter(x=>x!==i):[...picks,i]):[i];
        root.querySelectorAll('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',picks.includes(Number(el.dataset.choice))));const label=query('[data-selection-count]');if(label)label.textContent='Đã chọn '+picks.length+' từ';updateCheck();
      }else if(d.token!==undefined){
        if(picks.length<q.answer.length){picks.push(Number(d.token));b.disabled=true;updateCheck();}
      }else if(d.slot!==undefined){
        const [i]=picks.splice(Number(d.slot),1);
        if(i!==undefined)query('[data-token="'+i+'"]').disabled=false;
        updateCheck();
      }else if(d.pair!==undefined)flip(Number(d.pair),b);
      else if(d.time!==undefined)query('[data-video]').innerHTML=video(step().media?.video,{start:Number(d.time),autoplay:true});
      else if(d.review!==undefined){
        const holder=query('[data-review-video]');holder.hidden=!holder.hidden;
        b.setAttribute('aria-expanded',String(!holder.hidden));
        holder.innerHTML=holder.hidden?'':video(q.media.review,{start:q.media.start,end:q.media.end,autoplay:true});
      }else if(d.help!==undefined)query('.study-help').showModal();
      else if(d.speak!==undefined&&window.speechSynthesis){
        const text=q.transcript??step().transcript;if(typeof text!=='string'||!text)return;
        const utterance=new SpeechSynthesisUtterance(text);utterance.rate=Number(query('[data-speech-rate][aria-current=true]')?.dataset.speechRate)||1;utterance.lang='en-GB';
        window.speechSynthesis.cancel();window.speechSynthesis.speak(utterance);
      }else if(d.record!==undefined)record(b);
      else if(d.speechRate!==undefined)root.querySelectorAll('[data-speech-rate]').forEach(el=>el.setAttribute('aria-current',el===b));
    });
    window.addEventListener('pagehide',clear);
    if(testMode){
      const {mountTestPanel}=await import('./lesson-test.js');
      testPanel=mountTestPanel({root,fields,lesson,jumpToTestStep(value){
        clear();cursor=within(value,lesson.steps.length-1);index=0;render();
      },previewAnswer(correct){
        if(!assessable())return;
        const q=question();
        if(choices.has(step().type)){
          picks=correct?[...q.answer]:q.options.map((_,i)=>i).filter(i=>!q.answer.includes(i)).slice(0,1);
          root.querySelectorAll('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',picks.includes(Number(el.dataset.choice))));
        }
        if(academyTyped(step().type))root.querySelectorAll('[data-answer]').forEach((el,i)=>el.value=correct?(q.answer[i]??q.answer[0]):'…');
        if(ordering(step().type)){
          picks=q.answer.map(word=>bank().indexOf(word));
          if(!correct)picks.reverse();
          updateCheck();
        }
        query('[data-next]').disabled=false;
        check(correct);
      }});
    }
    render();
  }
  window.ELandLessonPlayer={mount};
})();
