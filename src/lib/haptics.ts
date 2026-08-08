let globalAudioContext: AudioContext | null = null;
let isIOSDevice = false;

// Initialize device detection on first load
if (typeof window !== 'undefined') {
  isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && "ontouchend" in document);
}

export const playHapticSound = (type: 'light' | 'medium' | 'heavy' = 'light') => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    if (!globalAudioContext) {
      globalAudioContext = new AudioContextClass();
    }
    
    if (globalAudioContext.state === 'suspended') {
      globalAudioContext.resume();
    }

    const osc = globalAudioContext.createOscillator();
    const gainNode = globalAudioContext.createGain();

    osc.type = 'sine';
    
    const now = globalAudioContext.currentTime;
    if (type === 'light') {
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.03);
      gainNode.gain.setValueAtTime(0.04, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.03);
      osc.start(now);
      osc.stop(now + 0.03);
    } else if (type === 'medium') {
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.05);
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'heavy') {
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.08);
      gainNode.gain.setValueAtTime(0.12, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    osc.connect(gainNode);
    gainNode.connect(globalAudioContext.destination);

  } catch (e) {
    // Ignore audio context errors
  }
};

export const triggerHaptic = (type: 'light' | 'medium' | 'heavy' | any = 'medium') => {
  const isString = typeof type === 'string';
  const hapticType = isString ? type : 'medium';

  let vibrated = false;
  try {
    if (navigator.vibrate) {
      if (hapticType === 'light') vibrated = navigator.vibrate(30);
      else if (hapticType === 'medium') vibrated = navigator.vibrate(60);
      else vibrated = navigator.vibrate(100);
    }
  } catch (e) {}

  // Only use the Audio fallback if hardware vibration failed or we are on iOS
  // Playing an oscillator on Android can cause frame drops and stuttering
  if (!vibrated || isIOSDevice) {
    playHapticSound(hapticType as 'light' | 'medium' | 'heavy');
  }
};
