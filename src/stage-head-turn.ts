const columns = 8;
const lastFrame = 60;
const centerFrame = lastFrame / 2;
const responseTimeMs = 40;

export function mountHeadTurn(canvas: HTMLCanvasElement, stage: HTMLElement) {
  const context = canvas.getContext('2d');
  const portrait = canvas.parentElement;
  if (!context || !portrait) return;

  const { width, height } = canvas;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(any-pointer: fine)');
  const canMove = () => finePointer.matches && !reduce.matches;
  const strip = new Image();
  let disposed = false;
  let requested = false;
  let ready = false;
  let visible = true;
  let pointerX: number | undefined;
  let lastPointerX: number | undefined;
  let goal = centerFrame;
  let position = centerFrame;
  let shown: number | undefined;
  let raf = 0;
  let previousTime = 0;

  function prepare() {
    if (!canMove() || requested) return;
    requested = true;
    strip.decoding = 'async';
    strip.fetchPriority = 'low';
    strip.src = '/media/avatar-frames.webp';
    void strip.decode().then(() => {
      if (disposed) return;
      ready = strip.naturalWidth === columns * width && strip.naturalHeight === Math.ceil((lastFrame + 1) / columns) * height;
      schedule();
    }).catch(() => { /* The neutral illustration stays visible if the frames cannot load. */ });
  }

  function schedule() {
    if (ready && visible && canMove() && !raf) raf = requestAnimationFrame(advance);
  }

  function advance(now: number) {
    raf = 0;
    if (!context || !portrait || !visible || !canMove()) return;

    if (pointerX !== undefined) {
      const bounds = stage.getBoundingClientRect();
      const progress = (pointerX - bounds.left - bounds.width * .14) / (bounds.width * .72);
      goal = Math.round(Math.min(1, Math.max(0, progress)) * lastFrame);
      lastPointerX = pointerX;
      pointerX = undefined;
    }

    const elapsed = previousTime ? Math.min(now - previousTime, 34) : 16;
    position += (goal - position) * (1 - Math.exp(-elapsed / responseTimeMs));
    const moving = Math.abs(goal - position) > .35;
    if (!moving) position = goal;
    const frame = Math.round(position);
    if (frame !== shown) {
      shown = frame;
      const left = (frame % columns) * width;
      const top = Math.floor(frame / columns) * height;
      // Keep the neutral pose on the same canvas as the moving frames.
      context.clearRect(0, 0, width, height);
      context.drawImage(strip, left, top, width, height, 0, 0, width, height);
      if (portrait.dataset.headRendered === undefined) portrait.dataset.headRendered = '';
    }
    previousTime = moving ? now : 0;
    if (moving) schedule();
  }

  function follow(event: PointerEvent) {
    if (!visible || !canMove() || event.pointerType === 'touch' || event.clientX === lastPointerX) return;
    pointerX = event.clientX;
    schedule();
  }

  function center() {
    pointerX = undefined;
    goal = centerFrame;
    schedule();
  }

  function holdPose() {
    pointerX = undefined;
    goal = position = shown ?? centerFrame;
    previousTime = 0;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  function onScroll() {
    if (shown !== undefined) holdPose();
  }

  function reset() {
    holdPose();
    lastPointerX = undefined;
    goal = position = centerFrame;
    shown = undefined;
    delete portrait?.dataset.headRendered;
  }

  function preferenceChanged() {
    if (canMove()) {
      prepare();
      schedule();
    } else reset();
  }

  stage.addEventListener('pointermove', follow, { passive: true });
  stage.addEventListener('pointerleave', center);
  window.addEventListener('scroll', onScroll, { passive: true });
  reduce.addEventListener('change', preferenceChanged);
  finePointer.addEventListener('change', preferenceChanged);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .08;
    if (visible) schedule();
    else reset();
  }, { threshold: .08 });
  observer.observe(stage);
  prepare();

  return () => {
    disposed = true;
    reset();
    observer.disconnect();
    strip.removeAttribute('src');
    stage.removeEventListener('pointermove', follow);
    stage.removeEventListener('pointerleave', center);
    window.removeEventListener('scroll', onScroll);
    reduce.removeEventListener('change', preferenceChanged);
    finePointer.removeEventListener('change', preferenceChanged);
  };
}
