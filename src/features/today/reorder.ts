/** Keep the grid stationary until release, including when the pointer crosses a control. */
export function installReorder(
  grid: HTMLElement,
  move: (from: string, to: string, after: boolean) => void,
) {
  let drag:
    | {
        pointer: number;
        card: HTMLElement;
        label: HTMLElement;
        x: number;
        y: number;
      }
    | undefined;
  let target: HTMLElement | null = null;
  let lastPointer: PointerEvent | undefined;
  let scrollFrame = 0;
  function clear() {
    if (!drag) return;
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    lastPointer = undefined;
    drag.card.classList.remove("dragging");
    drag.label.remove();
    target?.classList.remove("drop-target");
    target = null;
    drag = undefined;
  }
  grid.addEventListener("pointerdown", (e) => {
    const element = e.target as HTMLElement;
    const card = element.closest<HTMLElement>(".editing > [data-order-id]");
    if (
      !card ||
      !e.isPrimary ||
      e.button !== 0 ||
      element.closest("button,select,option")
    )
      return;
    const label = document.createElement("div");
    label.textContent = card.getAttribute("aria-label");
    label.className = "moving-label";
    label.setAttribute("aria-hidden", "true");
    drag = { card, label, x: e.clientX, y: e.clientY, pointer: e.pointerId };
    grid.setPointerCapture(e.pointerId);
  });
  function track(e: PointerEvent) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const { card, label, x, y } = drag;
    if (!label.isConnected) {
      if (Math.hypot(e.clientX - x, e.clientY - y) < 5) return;
      document.body.append(label);
      card.classList.add("dragging");
    }
    label.style.left =
      Math.max(
        4,
        Math.min(innerWidth - label.offsetWidth - 4, e.clientX + 12),
      ) + "px";
    label.style.top = e.clientY + 12 + "px";
    const next = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>(".editing > [data-order-id]");
    target?.classList.remove("drop-target");
    target = null;
    if (!next || next === card || !grid.contains(next)) return;
    const box = next.getBoundingClientRect();
    const beside = box.width < grid.clientWidth * 0.9;
    const amount = beside
      ? (e.clientX - box.left) / box.width
      : (e.clientY - box.top) / box.height;
    const after =
      Math.abs(amount - 0.5) < 0.05
        ? !!(
            card.compareDocumentPosition(next) &
            Node.DOCUMENT_POSITION_FOLLOWING
          )
        : amount > 0.5;
    next.dataset.edge = beside
      ? after
        ? "right"
        : "left"
      : after
        ? "bottom"
        : "top";
    next.dataset.after = String(after);
    next.classList.add("drop-target");
    target = next;
  }
  function scrollNearEdge() {
    scrollFrame = 0;
    if (!drag?.label.isConnected || !lastPointer) return;
    const y = lastPointer.clientY;
    const direction = y < 48 ? -1 : y > innerHeight - 48 ? 1 : 0;
    if (!direction) return;
    const before = window.scrollY;
    window.scrollBy({ top: direction * 14, behavior: "instant" });
    track(lastPointer);
    if (before !== window.scrollY) scrollFrame = requestAnimationFrame(scrollNearEdge);
  }
  grid.addEventListener("pointermove", (e) => {
    if (drag?.pointer !== e.pointerId) return;
    track(e);
    lastPointer = e;
    if (!scrollFrame && drag.label.isConnected) scrollFrame = requestAnimationFrame(scrollNearEdge);
  });
  grid.addEventListener("pointerup", (e) => {
    if (!drag || drag.pointer !== e.pointerId) return;
    track(e);
    const from = drag.card.dataset.orderId,
      to = target?.dataset.orderId,
      after = target?.dataset.after === "true";
    clear();
    if (from && to) move(from, to, after);
  });
  grid.addEventListener("lostpointercapture", clear);
  grid.addEventListener("pointercancel", clear);
  window.addEventListener("blur", clear);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") clear();
  });
}
