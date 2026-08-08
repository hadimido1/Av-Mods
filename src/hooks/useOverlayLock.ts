import { useEffect } from "react";

let globalOverlayCount = 0;

export function useOverlayLock(isOpen: boolean) {
  useEffect(() => {
    if (isOpen) {
      globalOverlayCount++;
      document.body.classList.add("overlay-active");
      document.body.setAttribute("data-overlay-open", "true");
      window.dispatchEvent(new CustomEvent("overlay-change", { detail: { count: globalOverlayCount, open: true } }));
    } else {
      if (globalOverlayCount > 0) globalOverlayCount--;
      if (globalOverlayCount === 0) {
        document.body.classList.remove("overlay-active");
        document.body.removeAttribute("data-overlay-open");
      }
      window.dispatchEvent(new CustomEvent("overlay-change", { detail: { count: globalOverlayCount, open: false } }));
    }

    return () => {
      if (isOpen) {
        if (globalOverlayCount > 0) globalOverlayCount--;
        if (globalOverlayCount === 0) {
          document.body.classList.remove("overlay-active");
          document.body.removeAttribute("data-overlay-open");
        }
        window.dispatchEvent(new CustomEvent("overlay-change", { detail: { count: globalOverlayCount, open: false } }));
      }
    };
  }, [isOpen]);
}
