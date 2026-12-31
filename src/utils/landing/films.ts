const calm = matchMedia("(prefers-reduced-motion: reduce)");

export function startFilms(root: ParentNode) {
  const films = [...root.querySelectorAll<HTMLVideoElement>("video[data-filme]")];
  const stoppedByHand = new Set<HTMLVideoElement>();
  const listening = new AbortController();
  const { signal } = listening;

  const mark = (film: HTMLVideoElement, stopped: boolean) => {
    const button = film.parentElement?.querySelector(".pausa");
    button?.setAttribute("aria-pressed", String(stopped));
    button?.setAttribute("aria-label", stopped ? "Tocar o vídeo" : "Pausar o vídeo");
  };
  const play = (film: HTMLVideoElement) => {
    film.play().then(
      () => mark(film, false),
      () => mark(film, true),
    );
  };
  const resume = (film: HTMLVideoElement) => {
    stoppedByHand.delete(film);
    play(film);
  };
  const stop = (film: HTMLVideoElement) => {
    stoppedByHand.add(film);
    film.pause();
    mark(film, true);
  };

  const near = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        (target as HTMLVideoElement).preload = "auto";
        near.unobserve(target);
      }),
    { rootMargin: "80%" },
  );
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        const film = target as HTMLVideoElement;
        if (!isIntersecting) film.pause();
        else if (!stoppedByHand.has(film)) play(film);
      }),
    { threshold: 0.3 },
  );

  const toggleSound = (film: HTMLVideoElement, button: Element) => {
    film.muted = !film.muted;
    button.toggleAttribute("data-tocando", !film.muted);
    if (film.muted) return;
    film.currentTime = 0;
    resume(film);
  };

  films.forEach((film) => {
    if (calm.matches) stop(film);
    const listen = film.parentElement?.querySelector(".ouvir");
    listen?.addEventListener("click", () => toggleSound(film, listen), { signal });
    near.observe(film);
    seen.observe(film);
    film.parentElement
      ?.querySelector(".pausa")
      ?.addEventListener("click", () => (film.paused ? resume(film) : stop(film)), { signal });
  });

  root.querySelectorAll<HTMLElement>("[data-passos]").forEach((list) => {
    const film = films.find((item) => item.dataset.filme === list.dataset.passos);
    if (!film) return;
    const steps = [...list.querySelectorAll("button")];
    const highlight = () => {
      const current =
        steps.findLast((step) => film.currentTime >= Number(step.dataset.tempo) - 0.05) ?? steps[0];
      steps.forEach((step) => step.setAttribute("aria-current", String(step === current)));
    };
    film.addEventListener("timeupdate", highlight, { signal });
    film.addEventListener("seeked", highlight, { signal });
    steps.forEach((step) =>
      step.addEventListener(
        "click",
        () => {
          film.preload = "auto";
          film.currentTime = Number(step.dataset.tempo);
          if (!calm.matches) resume(film);
        },
        { signal },
      ),
    );
  });

  return () => {
    listening.abort();
    near.disconnect();
    seen.disconnect();
    films.forEach((film) => film.pause());
  };
}
