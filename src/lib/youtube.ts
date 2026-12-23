const KEY = 'lateres_youtube_consent';
type State = 'granted' | 'denied' | 'undecided';

function read(): State {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'granted' || t === 'denied' ? t : 'undecided';
  } catch {
    return 'undecided';
  }
}

function loadVideos() {
  document.querySelectorAll<HTMLElement>('[data-yt-src]').forEach((el) => {
    if (el.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    // The player loads only when scrolled near, also for visitors who have already consented
    f.loading = 'lazy';
    f.src = el.dataset.ytSrc!;
    f.title = el.dataset.ytTitle || 'YouTube-video';
    f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    el.replaceChildren(f);
  });
}

/** Elements with data-yt-when="granted" etc. are only shown in those states. */
function sync(state: State) {
  document.querySelectorAll<HTMLElement>('[data-yt-when]').forEach((el) => {
    el.hidden = !el.dataset.ytWhen!.split(/\s+/).includes(state);
  });
}

function setState(state: State) {
  try {
    localStorage.setItem(KEY, state);
  } catch {}
  if (state === 'granted') loadVideos();
  else if (document.querySelector('[data-yt-src] iframe')) return location.reload();
  sync(state);
}

let initialized = false;
export function initYoutube() {
  if (initialized) return;
  initialized = true;
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-yt-allow]')) setState('granted');
    else if (t.closest('[data-yt-deny]')) setState('denied');
  });
  const state = read();
  if (state === 'granted') loadVideos();
  sync(state);
}
