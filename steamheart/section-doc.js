const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// Elements after the section in document order; they slide to their new position during the swap.
const following = (section) => {
  const list = [];
  for (let node = section; node && node !== document.body; node = node.parentElement)
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling)
      if (next.tagName !== "SCRIPT") list.push(next);
  return list.filter((el) => getComputedStyle(el).position !== "fixed");
};

for (const section of document.querySelectorAll(".project-section.has-doc")) {
  const toggle = section.querySelector(".doc-toggle");
  const summary = section.querySelector('[data-view="summary"]');
  const doc = section.querySelector('[data-view="doc"]');
  if (!toggle || !summary || !doc) continue;

  const swap = (showDoc) => {
    const outgoingView = showDoc ? summary : doc;
    for (const video of outgoingView.querySelectorAll("video")) video.pause();
    summary.hidden = showDoc;
    doc.hidden = !showDoc;
    section.classList.toggle("is-doc", showDoc);
    toggle.setAttribute("aria-pressed", String(showDoc));
    toggle.textContent = showDoc ? "요약으로" : "구현 방식";
    if (section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: "start", behavior: "instant" });
  };

  // /steamheart/#boss-doc opens that section's technical notes directly.
  const openFromHash = () => {
    if (location.hash.slice(1) !== doc.id) return;
    if (doc.hidden) swap(true);
    section.scrollIntoView({ block: "start", behavior: "instant" });
  };
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  toggle.addEventListener("click", () => {
    const showDoc = doc.hidden;
    if (!document.startViewTransition || reduceMotion.matches) { swap(showDoc); return; }
    const root = document.documentElement;
    const moved = following(section);
    root.classList.add("is-swapping-section");
    section.style.viewTransitionName = "section-swap";
    moved.forEach((el, i) => { el.style.viewTransitionName = `section-after-${i}`; });
    const transition = document.startViewTransition(() => {
      swap(showDoc);
      // Origin and reach of the circular reveal, measured from the toggle in the new layout.
      const box = section.getBoundingClientRect();
      const button = toggle.getBoundingClientRect();
      const x = button.left + button.width / 2 - box.left;
      const y = button.top + button.height / 2 - box.top;
      const reach = Math.hypot(Math.max(x, box.width - x), Math.min(box.height, innerHeight * 1.2));
      root.style.setProperty("--swap-bg", getComputedStyle(section).getPropertyValue("--bg"));
      root.style.setProperty("--swap-x", `${x}px`);
      root.style.setProperty("--swap-y", `${y}px`);
      root.style.setProperty("--swap-r", `${Math.ceil(reach)}px`);
    });
    transition.finished.finally(() => {
      section.style.viewTransitionName = "";
      moved.forEach((el) => { el.style.viewTransitionName = ""; });
      root.classList.remove("is-swapping-section");
    });
  });
}
