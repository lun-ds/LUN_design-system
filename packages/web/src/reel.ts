/**
 * The one behaviour of the showreel (LUN-18.3): it only adds to markup that already works. Without it the first slide shows and
 * a step link shows its slide by `:target`. With it the slides advance by themselves, a picture after `data-interval` seconds
 * and a video when it ends, and the last one is followed by the first. A button pauses it (it is shown by this module only),
 * a step reached by the keyboard holds it, and under reduced motion it starts paused.
 */
const FALLBACK = 60_000;

export function initReel(root: HTMLElement): () => void {
  const slides = [...root.querySelectorAll<HTMLElement>('.lun-reel-slide')];
  const steps = [...root.querySelectorAll<HTMLElement>('.lun-reel-step')];
  const button = root.querySelector<HTMLButtonElement>('.lun-reel-pause');
  const videos = [...root.querySelectorAll<HTMLVideoElement>('video')];
  const interval = (Number(root.dataset.interval) || 6) * 1000;
  const live = root.querySelector<HTMLElement>('.lun-reel-view');
  if (slides.length < 2 || slides.length !== steps.length) return () => undefined;

  let current = 0;
  let timer: number | undefined;
  let listening: HTMLVideoElement | undefined;
  let byUser = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let byFocus = false;
  const looped = videos.filter((video) => video.loop);

  const stop = () => {
    window.clearTimeout(timer);
    listening?.removeEventListener('ended', next);
    listening?.removeEventListener('error', next);
    listening = undefined;
  };
  const line = (ms: number) => {
    // The step's line runs for as long as the slide stays; restarting it needs a frame without the animation.
    const step = steps[current];
    step.style.setProperty('--lun-reel-duration', `${ms}ms`);
    step.removeAttribute('data-running');
    void step.offsetWidth;
    step.setAttribute('data-running', '');
  };
  const running = () => !byUser && !byFocus;
  function show(index: number) {
    stop();
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.toggleAttribute('data-active', i === current));
    steps.forEach((step, i) => {
      if (i === current) step.setAttribute('aria-current', 'true');
      else {
        step.removeAttribute('aria-current');
        step.removeAttribute('data-running');
      }
    });
    videos.forEach((video) => {
      if (!slides[current].contains(video)) {
        video.pause();
        video.currentTime = 0;
      }
    });
    if (!running()) return;
    const video = slides[current].querySelector('video');
    if (video) {
      listening = video;
      video.addEventListener('ended', next);
      video.addEventListener('error', next);
      void video.play().catch(() => undefined);
      line(Number.isFinite(video.duration) ? video.duration * 1000 : interval);
      timer = window.setTimeout(next, FALLBACK);
    } else {
      line(interval);
      timer = window.setTimeout(next, interval);
    }
  }
  function next() {
    show(current + 1);
  }
  const settle = () => {
    root.toggleAttribute('data-paused', !running());
    live?.setAttribute('aria-live', running() ? 'off' : 'polite');
    if (running()) show(current);
    else {
      stop();
      steps[current].removeAttribute('data-running');
      slides[current].querySelector('video')?.pause();
    }
  };
  const onStep = (event: Event) => {
    const index = steps.indexOf(event.currentTarget as HTMLElement);
    event.preventDefault();
    show(index);
  };
  const onPause = () => {
    byUser = !byUser;
    button?.setAttribute('aria-pressed', String(byUser));
    settle();
  };
  const onFocusIn = (event: FocusEvent) => {
    // Only a step reached by the keyboard holds the advance, so that reading a step is not interrupted; the pause button is not held.
    const target = event.target as HTMLElement;
    if (byFocus || !target.matches('.lun-reel-step:focus-visible')) return;
    byFocus = true;
    settle();
  };
  const onFocusOut = (event: FocusEvent) => {
    if ((event.relatedTarget as HTMLElement | null)?.matches('.lun-reel-step')) return;
    if (!byFocus) return;
    byFocus = false;
    settle();
  };

  looped.forEach((video) => (video.loop = false));
  steps.forEach((step) => step.addEventListener('click', onStep));
  button?.addEventListener('click', onPause);
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  if (button) {
    button.hidden = false;
    button.setAttribute('aria-pressed', String(byUser));
  }
  root.setAttribute('data-ready', '');
  slides.forEach((slide, i) => slide.toggleAttribute('data-active', i === 0));
  settle();

  return () => {
    stop();
    steps.forEach((step) => {
      step.removeEventListener('click', onStep);
      step.removeAttribute('data-running');
    });
    button?.removeEventListener('click', onPause);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
    if (button) button.hidden = true;
    looped.forEach((video) => (video.loop = true));
    root.removeAttribute('data-ready');
    root.removeAttribute('data-paused');
    slides.forEach((slide) => slide.removeAttribute('data-active'));
    steps.forEach((step, i) =>
      i === 0 ? step.setAttribute('aria-current', 'true') : step.removeAttribute('aria-current'),
    );
  };
}
