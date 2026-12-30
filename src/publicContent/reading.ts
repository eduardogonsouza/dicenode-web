import "../styles/public.css";
import "../styles/reading.css";
import { startFilms } from "../utils/landing/films";

document.documentElement.classList.add("viva");

const lit = new IntersectionObserver(
  (entries) =>
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      target.classList.add("vista");
      lit.unobserve(target);
    }),
  { threshold: 0.55 },
);
document.querySelectorAll(".foto, .nome").forEach((item) => lit.observe(item));

const indexLinks = document.querySelectorAll<HTMLAnchorElement>(".indice a");
const reading = new IntersectionObserver(
  (entries) =>
    entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      indexLinks.forEach((link) =>
        link.setAttribute("aria-current", String(link.hash === `#${target.id}`)),
      );
    }),
  { rootMargin: "-30% 0px -60%" },
);
document.querySelectorAll(".passo").forEach((step) => reading.observe(step));

startFilms(document);
