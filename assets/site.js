/* Everything on the conference site also works from a local file. */
(() => {
  "use strict";

  const nav = document.querySelector("#site-nav");
  const toggle = document.querySelector(".menu-toggle");
  const groups = Array.from(nav.querySelectorAll(".nav-group"));
  const narrow = window.matchMedia("(max-width: 65.99rem)");
  const desktopHover = window.matchMedia("(min-width: 66rem) and (hover: hover)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Retain the ?page= links used by the preceding conference website.
  if (document.body.dataset.page === "index.html") {
    const page = new URLSearchParams(location.search).get("page");
    const filenames = Array.from(nav.querySelectorAll("a"), link => link.getAttribute("href"));
    if (page && page !== "index.html" && filenames.includes(page)) {
      location.replace(page + location.hash);
      return;
    }
  }

  function closeGroups(except) {
    for (const group of groups) {
      if (group !== except) group.open = false;
    }
  }

  function setMobileMenu(open) {
    nav.classList.toggle("mobile-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    if (!open) closeGroups();
  }

  toggle.hidden = false;
  document.documentElement.classList.add("nav-ready");
  toggle.addEventListener("click", () => setMobileMenu(!nav.classList.contains("mobile-open")));
  narrow.addEventListener("change", () => setMobileMenu(false));

  for (const group of groups) {
    const summary = group.querySelector("summary");
    let openedOnHover = false;

    group.addEventListener("toggle", () => {
      if (group.open) closeGroups(group);
    });
    group.addEventListener("pointerenter", event => {
      if (desktopHover.matches && event.pointerType === "mouse" && !group.open) {
        closeGroups(group);
        group.open = true;
        openedOnHover = true;
      }
    });
    group.addEventListener("pointerleave", () => {
      openedOnHover = false;
      if (desktopHover.matches && !group.matches(":focus-within")) group.open = false;
    });
    summary.addEventListener("click", event => {
      if (openedOnHover && event.detail > 0 && group.open) {
        // A click immediately after hover should keep the choices visible.
        event.preventDefault();
      }
      openedOnHover = false;
    });
  }

  document.addEventListener("pointerdown", event => {
    if (!nav.contains(event.target) && !toggle.contains(event.target)) setMobileMenu(false);
  });
  document.addEventListener("focusin", event => {
    for (const group of groups) {
      if (!group.contains(event.target)) group.open = false;
    }
    if (!nav.contains(event.target) && event.target !== toggle) setMobileMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const currentGroup = groups.find(group => group.open);
    if (currentGroup) {
      currentGroup.open = false;
      currentGroup.querySelector("summary").focus();
    } else if (nav.classList.contains("mobile-open")) {
      setMobileMenu(false);
      toggle.focus();
    }
  });

  const topLink = document.querySelector(".to-top");
  function updateTopLink() {
    topLink.hidden = window.scrollY < 80;
  }
  window.addEventListener("scroll", updateTopLink, { passive: true });
  updateTopLink();

  const hero = document.querySelector(".hero");
  if (!hero) return;
  const slides = Array.from(hero.querySelectorAll(".slide"));
  const motionButton = hero.querySelector(".motion-toggle");
  let current = 0;
  let paused = reducedMotion.matches;
  let timer;
  let touchStart = null;

  function showSlide(index) {
    slides[current].classList.remove("is-current");
    slides[current].setAttribute("aria-hidden", "true");
    current = (index + slides.length) % slides.length;
    slides[current].classList.add("is-current");
    slides[current].removeAttribute("aria-hidden");
  }

  function updatePlayback() {
    window.clearInterval(timer);
    motionButton.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    motionButton.title = motionButton.getAttribute("aria-label");
    motionButton.classList.toggle("is-paused", paused);
    if (!paused && !document.hidden) {
      timer = window.setInterval(() => showSlide(current + 1), 10000);
    }
  }

  function advance(direction) {
    showSlide(current + direction);
    updatePlayback();
  }

  motionButton.hidden = false;
  motionButton.addEventListener("click", () => {
    paused = !paused;
    updatePlayback();
  });
  hero.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      advance(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  hero.addEventListener("touchstart", event => {
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  hero.addEventListener("touchcancel", () => { touchStart = null; });
  hero.addEventListener("touchend", event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) >= 50 && Math.abs(dx) > Math.abs(dy)) advance(dx < 0 ? 1 : -1);
  }, { passive: true });
  reducedMotion.addEventListener("change", event => {
    paused = event.matches;
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
  updatePlayback();
})();
