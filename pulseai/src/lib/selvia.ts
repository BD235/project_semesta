export type ClassToken = string | false | null | undefined;

export function cx(...tokens: ReadonlyArray<ClassToken>): string {
  return tokens.filter((token): token is string => Boolean(token)).join(" ");
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || typeof document === "undefined") {
    return false;
  }

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the selection-based path when permission is denied.
    }
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.setAttribute("aria-hidden", "true");
  field.tabIndex = -1;
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.opacity = "0";
  field.style.pointerEvents = "none";
  const previousFocus = document.activeElement;
  document.body.append(field);
  field.focus();
  field.select();
  field.setSelectionRange(0, text.length);

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }
}

interface SpotlightAction {
  destroy(): void;
}

export function pointerSpotlight(node: HTMLElement): SpotlightAction {
  if (typeof window === "undefined") {
    return { destroy() {} };
  }

  const finePointer = window.matchMedia("(pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let pointerX = 0;
  let pointerY = 0;

  const commit = (): void => {
    frame = 0;
    node.style.setProperty("--spot-x", `${pointerX}px`);
    node.style.setProperty("--spot-y", `${pointerY}px`);
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (!finePointer.matches || reducedMotion.matches) return;
    const bounds = node.getBoundingClientRect();
    pointerX = event.clientX - bounds.left;
    pointerY = event.clientY - bounds.top;
    if (frame === 0) {
      frame = window.requestAnimationFrame(commit);
    }
  };

  const onPointerEnter = (): void => {
    if (!finePointer.matches || reducedMotion.matches) return;
    node.style.setProperty("--spot-opacity", "1");
  };

  const onPointerLeave = (): void => {
    node.style.setProperty("--spot-opacity", "0");
  };

  node.addEventListener("pointermove", onPointerMove, { passive: true });
  node.addEventListener("pointerenter", onPointerEnter);
  node.addEventListener("pointerleave", onPointerLeave);

  return {
    destroy() {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onPointerMove);
      node.removeEventListener("pointerenter", onPointerEnter);
      node.removeEventListener("pointerleave", onPointerLeave);
    },
  };
}
