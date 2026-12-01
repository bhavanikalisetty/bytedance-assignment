export function loadCore() {
  if (document.querySelector("core-view"))
    import("./core-view.js").catch(() => {
      for (const view of document.querySelectorAll("core-view"))
        view.innerHTML =
          '<div class="core-fallback" aria-label="Quest drum study"></div>';
    });
}
