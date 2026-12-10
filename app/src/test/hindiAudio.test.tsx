import { describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { playHindiClip, stopActiveAudio } from '../services/audioPlayer';

describe('Hindi Audio Clips & Player', () => {
  it('bundles all three MP3 clips locally in public/audio', () => {
    const audioDir = resolve(__dirname, '../../public/audio');
    expect(existsSync(resolve(audioDir, 'hi_low_risk.mp3'))).toBe(true);
    expect(existsSync(resolve(audioDir, 'hi_high_risk.mp3'))).toBe(true);
    expect(existsSync(resolve(audioDir, 'hi_retake.mp3'))).toBe(true);
  });

  it('plays the requested Hindi MP3 clip on user tap', async () => {
    const playSpy = vi.fn().mockResolvedValue(undefined);
    const pauseSpy = vi.fn();
    let constructedSrc = '';

    class MockAudio {
      src: string;
      currentTime = 0;
      onended: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(src: string) {
        this.src = src;
        constructedSrc = src;
      }
      play = playSpy;
      pause = pauseSpy;
    }

    vi.stubGlobal('Audio', MockAudio);

    const ok = await playHindiClip('high_risk');
    expect(ok).toBe(true);
    expect(constructedSrc).toBe('/audio/hi_high_risk.mp3');
    expect(playSpy).toHaveBeenCalledTimes(1);

    stopActiveAudio();
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});
