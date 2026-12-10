export type AudioClipKey = 'low_risk' | 'high_risk' | 'retake';

const AUDIO_CLIP_PATHS: Record<AudioClipKey, string> = {
  low_risk: '/audio/hi_low_risk.mp3',
  high_risk: '/audio/hi_high_risk.mp3',
  retake: '/audio/hi_retake.mp3',
};

let activeAudio: HTMLAudioElement | null = null;

export function stopActiveAudio(): void {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

export async function playHindiClip(
  clip: AudioClipKey,
  callbacks?: { onEnded?: () => void; onError?: () => void },
): Promise<boolean> {
  stopActiveAudio();
  const src = AUDIO_CLIP_PATHS[clip];
  try {
    const audio = new Audio(src);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      callbacks?.onEnded?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
      callbacks?.onError?.();
    };
    await audio.play();
    return true;
  } catch {
    activeAudio = null;
    callbacks?.onError?.();
    return false;
  }
}
