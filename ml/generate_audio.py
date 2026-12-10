"""Generate bundled Hindi MP3 guidance clips once using gTTS."""

from pathlib import Path
from gtts import gTTS

CLIPS = {
    "hi_low_risk.mp3": "खतरा कम लग रहा है। यह जाँच पक्की नहीं है। तकलीफ़ हो तो डॉक्टर से मिलें।",
    "hi_high_risk.mp3": "खून की कमी का खतरा हो सकता है। कृपया खून की जाँच करवाएँ।",
    "hi_retake.mp3": "फ़ोटो साफ़ नहीं है। कृपया दोबारा फ़ोटो लें।",
}


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    out_dir = root / "app" / "public" / "audio"
    out_dir.mkdir(parents=True, exist_ok=True)

    for filename, text in CLIPS.items():
        target = out_dir / filename
        tts = gTTS(text=text, lang="hi", slow=False)
        tts.save(str(target))
        size_kb = target.stat().st_size / 1024
        print(f"Generated {target} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
