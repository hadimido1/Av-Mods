import { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { LogOut } from "lucide-react";
import { triggerHaptic } from "../lib/haptics";

export function ExitGuard() {
  const location = useLocation();
  const navigate = useNavigate();
  const [showToast, setShowToast] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const lastPopTime = useRef(0);
  const confirmShowing = useRef(false);

  useEffect(() => {
    confirmShowing.current = showConfirm;
  }, [showConfirm]);

  useEffect(() => {
    // Only apply trap on home page
    if (location.pathname !== "/") {
      return;
    }

    // Push trap state only once
    if (!window.history.state || !window.history.state.trap) {
      window.history.pushState({ trap: true }, "");
    }

    const handlePopState = (e: PopStateEvent) => {
      if ((window as any).isModalOpen) {
        window.dispatchEvent(new Event("closeModals"));
        window.history.pushState({ trap: true }, "");
        return;
      }

      if (confirmShowing.current) {
        setShowConfirm(false);
        window.history.pushState({ trap: true }, "");
        return;
      }

      const now = Date.now();
      if (now - lastPopTime.current < 2000) {
        setShowToast(false);
        setShowConfirm(true);
        triggerHaptic('heavy');
        window.history.pushState({ trap: true }, "");
      } else {
        lastPopTime.current = now;
        setShowToast(true);
        triggerHaptic('light');
        window.history.pushState({ trap: true }, "");
        
        setTimeout(() => {
          setShowToast(false);
        }, 2000);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [location.pathname]);

  const handleExit = () => {
    window.close();
    setTimeout(() => {
      navigate(-10);
    }, 100);
  };

  return (
    <>
      <AnimatePresence>
        {showToast && !showConfirm && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[200] bg-[#1c1c1e] border border-white/20 px-6 py-3 rounded-full shadow-2xl pointer-events-none"
          >
            <span className="text-white font-medium text-sm whitespace-nowrap">Press back again to exit</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="w-full max-w-sm rounded-[2.5rem] bg-[#1c1c1e] border border-white/20 p-8 shadow-2xl relative text-center"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-[#ff453a]/20 border border-[#ff453a]/30 mx-auto mb-6 shadow-lg shadow-[#ff453a]/30">
                <LogOut className="h-10 w-10 text-[#ff453a]" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">Exit AvMods</h2>
              <p className="text-[15px] font-medium text-white/70 mb-8 leading-relaxed">
                Are you sure you want to close the application?
              </p>
              
              <div className="flex gap-4 w-full">
                <button
                  onClick={() => { triggerHaptic('light'); setShowConfirm(false); }}
                  className="flex-1 bg-white/10 active:bg-white/20 text-white font-bold py-4 rounded-[1.25rem] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { triggerHaptic('heavy'); handleExit(); }}
                  className="flex-1 bg-[#ff453a] active:bg-[#ff453a]/80 text-white font-bold py-4 rounded-[1.25rem] transition-colors shadow-[0_0_20px_rgba(255,69,58,0.4)]"
                >
                  Exit
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
