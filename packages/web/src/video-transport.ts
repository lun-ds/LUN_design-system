/**
 * The transport of the video (LUN-18.3, LUN-18.11), added to markup that already works: without it the video is the browser's own
 * player. With it the native controls go and the bar inside the picture is shown: play and pause, the time, the position (a range:
 * the arrow keys move it by five seconds), the captions (drawn above the bar, where the picture's own words stand), the sound and
 * the full screen. The bar is shown while the video is paused and for three seconds after the pointer, a key or the focus while it
 * plays; hidden it keeps its place and the focus brings it back. Returns the function that takes it away again.
 */
const HIDE_AFTER = 3000;
const SEEK = 5;

const clock = (seconds: number) => {
  const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = String(whole % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};

export function initVideo(root: HTMLElement): () => void {
  const q = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector);
  const video = q<HTMLVideoElement>('video');
  const picture = q('.lun-video-picture');
  const bar = q('.lun-video-bar');
  const play = q<HTMLButtonElement>('.lun-video-play');
  const range = q<HTMLInputElement>('.lun-video-range');
  const fill = q('.lun-video-fill');
  const time = q('.lun-video-time');
  const length = q('.lun-video-length');
  const sound = q<HTMLButtonElement>('.lun-video-sound');
  const full = q<HTMLButtonElement>('.lun-video-full');
  const captions = q<HTMLButtonElement>('.lun-video-captions');
  const cue = q('.lun-video-cue');
  if (!video || !picture || !bar || !play || !range || !fill || !time || !length || !sound)
    return () => undefined;

  let rest: number | undefined;
  const wake = () => {
    window.clearTimeout(rest);
    bar.setAttribute('data-shown', 'true');
    if (!video.paused && !video.ended)
      rest = window.setTimeout(() => bar.setAttribute('data-shown', 'false'), HIDE_AFTER);
  };
  const duration = () => (Number.isFinite(video.duration) ? video.duration : 0);
  const draw = () => {
    time.textContent = clock(video.currentTime);
    length.textContent = clock(duration());
    range.max = String(duration());
    range.value = String(video.currentTime);
    range.setAttribute('aria-valuetext', clock(video.currentTime));
    fill.style.setProperty(
      '--lun-video-progress',
      String(duration() ? video.currentTime / duration() : 0),
    );
  };
  const state = () => {
    play.setAttribute('aria-pressed', String(!video.paused && !video.ended));
    sound.setAttribute('aria-pressed', String(video.muted || video.volume === 0));
    wake();
  };
  const toggle = () => {
    if (video.paused || video.ended) void video.play().catch(() => undefined);
    else video.pause();
  };
  const seek = () => {
    video.currentTime = Number(range.value);
    draw();
  };
  const key = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -SEEK, ArrowRight: SEEK }[event.key];
    if (!step) return;
    event.preventDefault();
    video.currentTime = Math.min(Math.max(video.currentTime + step, 0), duration());
    draw();
  };
  const mute = () => {
    video.muted = !video.muted;
    state();
  };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void picture.requestFullscreen?.();
  };

  // The captions are drawn here, above the bar: the browser's own would stand under it.
  const tracks = [...video.textTracks].filter(
    (t) => t.kind === 'captions' || t.kind === 'subtitles',
  );
  let on = tracks.some((t) => t.mode === 'showing');
  const words = () => {
    if (!cue) return;
    const active = on ? tracks.flatMap((t) => [...(t.activeCues ?? [])]) : [];
    cue.replaceChildren(...active.map((c) => (c as VTTCue).getCueAsHTML()));
    cue.hidden = active.length === 0;
  };
  const apply = () => {
    tracks.forEach((t) => (t.mode = on ? 'hidden' : 'disabled'));
    captions?.setAttribute('aria-pressed', String(on));
    words();
  };
  tracks.forEach((t) => t.addEventListener('cuechange', words));
  const toggleCaptions = () => {
    on = !on;
    apply();
  };

  video.removeAttribute('controls');
  bar.hidden = false;
  bar.setAttribute('data-shown', 'true');
  if (captions) captions.hidden = tracks.length === 0;
  if (full) full.hidden = !document.fullscreenEnabled;
  if (tracks.length) apply();
  draw();
  state();

  const media = ['timeupdate', 'loadedmetadata', 'durationchange', 'seeked'] as const;
  const changes = ['play', 'pause', 'ended', 'volumechange'] as const;
  media.forEach((name) => video.addEventListener(name, draw));
  changes.forEach((name) => video.addEventListener(name, state));
  play.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  range.addEventListener('input', seek);
  range.addEventListener('keydown', key);
  sound.addEventListener('click', mute);
  full?.addEventListener('click', fullscreen);
  captions?.addEventListener('click', toggleCaptions);
  picture.addEventListener('pointermove', wake);
  picture.addEventListener('keydown', wake);
  bar.addEventListener('focusin', wake);

  return () => {
    window.clearTimeout(rest);
    media.forEach((name) => video.removeEventListener(name, draw));
    changes.forEach((name) => video.removeEventListener(name, state));
    play.removeEventListener('click', toggle);
    video.removeEventListener('click', toggle);
    range.removeEventListener('input', seek);
    range.removeEventListener('keydown', key);
    sound.removeEventListener('click', mute);
    full?.removeEventListener('click', fullscreen);
    captions?.removeEventListener('click', toggleCaptions);
    picture.removeEventListener('pointermove', wake);
    picture.removeEventListener('keydown', wake);
    bar.removeEventListener('focusin', wake);
    tracks.forEach((t) => t.removeEventListener('cuechange', words));
    video.setAttribute('controls', '');
    bar.hidden = true;
  };
}
