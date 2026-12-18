let youtubeApi;

function loadYouTube() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  youtubeApi ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      resolve(window.YT);
      previous?.();
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      script.remove();
      window.onYouTubeIframeAPIReady = previous;
      youtubeApi = undefined;
      reject(new Error('Không tải được trình phát YouTube.'));
    };
    document.head.append(script);
  });
  return youtubeApi;
}

function withTimeout(task, signal, ms) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => settle(reject, signal.reason);
    const timer = setTimeout(() => settle(reject, new Error('Video chưa sẵn sàng.')), ms);
    function settle(callback, value) {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      callback(value);
    }
    signal.addEventListener('abort', abort, { once: true });
    task.then(value => settle(resolve, value), error => settle(reject, error));
  });
}

async function createPlayer(host, url, signal) {
  const { hostname, pathname, searchParams } = url;
  const id = hostname === 'youtu.be' ? pathname.slice(1) :
    ['youtube.com','www.youtube.com','www.youtube-nocookie.com'].includes(hostname) ?
      searchParams.get('v') || pathname.split('/').at(-1) : null;
  if (id && /^[\w-]{11}$/.test(id)) {
    const yt = await withTimeout(loadYouTube(), signal, 12000);
    signal.throwIfAborted();
    const frame = document.createElement('iframe');
    frame.className = 'study-video studio-video-player';
    frame.title = 'Video mẫu lồng tiếng';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    const params = new URLSearchParams({ enablejsapi: 1, origin: location.origin, playsinline: 1, rel: 0 });
    frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?' + params;
    host.append(frame);

    let player, playback;
    try {
      await withTimeout(new Promise((resolve, reject) => {
        player = new yt.Player(frame, {
          events: {
            onReady: resolve,
            onStateChange: event => {
              if (event.data === yt.PlayerState.PLAYING) playback?.resolve();
            },
            onError: () => {
              const error = new Error('Video YouTube không phát được.');
              reject(error);
              playback?.reject(error);
            },
            onAutoplayBlocked: () => playback?.reject(new Error('Trình duyệt đã chặn phát tự động.'))
          }
        });
      }), signal, 12000);
    } catch (error) {
      player?.destroy();
      frame.remove();
      throw error;
    }

    return {
      play(start, end, muted, playSignal) {
        return withTimeout(new Promise((resolve, reject) => {
          playback = { resolve, reject };
          if (muted) player.mute();
          else player.unMute();
          player.loadVideoById({ videoId: id, startSeconds: start, endSeconds: end });
        }), playSignal, 12000).finally(() => { playback = null; });
      },
      time: () => player.getCurrentTime(),
      pause: () => player.pauseVideo(),
      destroy: () => player.destroy()
    };
  }

  const video = document.createElement('video');
  video.className = 'study-video studio-video-player';
  video.controls = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = url.href;
  host.append(video);
  return {
    async play(start, end, muted, playSignal) {
      video.muted = muted;
      video.currentTime = start;
      await withTimeout(video.play(), playSignal, 12000);
    },
    time: () => video.currentTime,
    pause: () => video.pause(),
    destroy() {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    }
  };
}

export function bindStudioVideo(root) {
  const studio = root.querySelector('[data-studio-video]');
  if (!studio) return null;
  const host = studio.querySelector('.poster');
  const transcript = studio.querySelector('.studio-transcript');
  const cues = [...transcript.querySelectorAll('[data-cue-start]')];
  const countdown = studio.querySelector('[data-studio-countdown]');
  const message = studio.querySelector('[data-video-status]');
  const lifetime = new AbortController();
  const clipStart = Number(studio.dataset.clipStart) || 0;
  const clipEnd = Number(studio.dataset.clipEnd) || undefined;
  let player, loading, ticker, active;
  let previewRequest;

  function showCue(cue, behavior = 'smooth') {
    if (!cue || cue === active) return;
    active?.removeAttribute('aria-current');
    active = cue;
    cue.setAttribute('aria-current', 'true');
    const scrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : behavior;
    transcript.scrollTo({ top: cue.offsetTop, behavior: scrollBehavior });
  }

  showCue(transcript.querySelector('[aria-current]'), 'instant');

  function load() {
    if (!host) return Promise.reject(new Error('Cảnh này chưa có video.'));
    loading ??= createPlayer(host, new URL(studio.dataset.studioVideo, location.href), lifetime.signal)
      .then(instance => {
        if (lifetime.signal.aborted) {
          instance.destroy();
          lifetime.signal.throwIfAborted();
        }
        player = instance;
        return instance;
      }).catch(error => {
        loading = undefined;
        throw error;
      });
    return loading;
  }

  function pause() {
    clearInterval(ticker);
    player?.pause();
  }

  async function play(muted, signal) {
    await withTimeout(load(), signal, 15000);
    signal.throwIfAborted();
    await player.play(clipStart, clipEnd, muted, signal);
    signal.throwIfAborted();
    clearInterval(ticker);
    const update = () => {
      const time = player.time();
      const cue = cues.findLast(line => time >= Number(line.dataset.cueStart) && time < Number(line.dataset.cueEnd));
      showCue(cue);
      if (clipEnd && time >= clipEnd) pause();
    };
    ticker = setInterval(update, 100);
    update();
  }

  async function preview() {
    previewRequest?.abort();
    previewRequest = new AbortController();
    const { signal } = previewRequest;
    message.textContent = '';
    try {
      await play(false, signal);
    } catch {
      if (!signal.aborted) message.textContent = 'Video chưa tự phát. Em có thể bấm phát trong khung video.';
    }
  }

  async function prepare(signal) {
    previewRequest?.abort();
    pause();
    message.textContent = '';
    load().catch(() => {});
    const end = performance.now() + 5000;
    const tick = () => {
      const seconds = String(Math.max(1, Math.ceil((end-performance.now())/1000)));
      if (countdown.textContent !== seconds) countdown.textContent = seconds;
    };
    tick();
    countdown.hidden = false;
    const interval = setInterval(tick, 50);
    let timer;
    try {
      await withTimeout(new Promise(resolve => { timer = setTimeout(resolve, 5000); }), signal, 7000);
      clearInterval(interval);
      countdown.textContent = 'Đang mở video…';
      await play(true, signal);
    } finally {
      clearInterval(interval);
      clearTimeout(timer);
      countdown.hidden = true;
    }
  }

  return {
    preview, prepare, pause,
    destroy() {
      previewRequest?.abort();
      lifetime.abort();
      pause();
      player?.destroy();
    }
  };
}
