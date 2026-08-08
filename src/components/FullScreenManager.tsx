import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { triggerHaptic } from "../lib/haptics";

export function useFullScreen() {
  const [isFullscreen, setIsFullscreen] = useState(() => !!document.fullscreenElement);

  useEffect(() => {
    const handleFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFSChange);
    document.addEventListener("webkitfullscreenchange", handleFSChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFSChange);
      document.removeEventListener("webkitfullscreenchange", handleFSChange);
    };
  }, []);

  const toggleFullScreen = async () => {
    triggerHaptic("medium");
    try {
      if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
          await elem.requestFullscreen();
        } else if ((elem as any).webkitRequestFullscreen) {
          await (elem as any).webkitRequestFullscreen();
        } else if ((elem as any).msRequestFullscreen) {
          await (elem as any).msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
      }
    } catch (e) {
      console.log("Fullscreen request was prevented or not supported:", e);
    }
  };

  return { isFullscreen, toggleFullScreen };
}

export function FullScreenAutoTrigger() {
  useEffect(() => {
    // Attempt fullscreen on initial user interaction (click/touch anywhere)
    let autoTriggered = false;

    const handleFirstUserInteraction = () => {
      if (autoTriggered) return;
      autoTriggered = true;

      if (!document.fullscreenElement) {
        const elem = document.documentElement;
        if (elem.requestFullscreen) {
          elem.requestFullscreen().catch(() => {});
        } else if ((elem as any).webkitRequestFullscreen) {
          (elem as any).webkitRequestFullscreen();
        }
      }

      // Cleanup listener after first interaction
      window.removeEventListener("click", handleFirstUserInteraction);
      window.removeEventListener("touchstart", handleFirstUserInteraction);
    };

    window.addEventListener("click", handleFirstUserInteraction, { passive: true });
    window.addEventListener("touchstart", handleFirstUserInteraction, { passive: true });

    // Prevent browser pull-to-refresh while allowing rubberband bounce
    let lastTouchY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const touchY = e.touches[0].clientY;
        const touchDiff = touchY - lastTouchY;
        // If at top of page and pulling down, prevent browser pull-to-refresh reload
        if (window.scrollY <= 0 && touchDiff > 0) {
          if (e.cancelable) {
            e.preventDefault();
          }
        }
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });

    return () => {
      window.removeEventListener("click", handleFirstUserInteraction);
      window.removeEventListener("touchstart", handleFirstUserInteraction);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  return null;
}

export function FullScreenToggleButton({ isLight }: { isLight?: boolean }) {
  const { isFullscreen, toggleFullScreen } = useFullScreen();

  return (
    <button
      type="button"
      onClick={toggleFullScreen}
      className={`p-2 rounded-xl border transition flex items-center justify-center ${
        isLight
          ? "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
          : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
      }`}
      title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
    >
      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
    </button>
  );
}
