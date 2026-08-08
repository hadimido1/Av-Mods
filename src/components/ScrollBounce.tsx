import { useEffect } from "react";

export function ScrollBounce() {
  useEffect(() => {
    // Enable smooth momentum scrolling on root container
    document.documentElement.style.scrollBehavior = "smooth";
    
    return () => {
      document.documentElement.style.scrollBehavior = "";
    };
  }, []);

  return null;
}
