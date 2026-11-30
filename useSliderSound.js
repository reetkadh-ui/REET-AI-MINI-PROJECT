import { useRef, useCallback } from 'react';

export function useSliderSound(volume = 0.3) {
  const audioRef = useRef(null);

  const playClick = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio('/sounds/click.mp3');
      audioRef.current.volume = volume;
    }
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(e => console.log('Audio play failed (interaction required)', e));
  }, [volume]);

  return { playClick };
}
