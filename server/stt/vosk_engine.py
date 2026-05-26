import json
import logging
from pathlib import Path

from vosk import KaldiRecognizer, Model

from config import VOSK_MODEL

logger = logging.getLogger(__name__)

MODELS_DIR = Path(__file__).resolve().parent.parent / "models"

MODEL_REGISTRY: dict[str, dict[str, str]] = {
    "ru-small": {
        "dir": "vosk-model-small-ru-0.22",
        "url": "https://alphacephei.com/vosk/models/vosk-model-small-ru-0.22.zip",
    },
    "ru-large": {
        "dir": "vosk-model-ru-0.42",
        "url": "https://alphacephei.com/vosk/models/vosk-model-ru-0.42.zip",
    },
    "ru": {
        "dir": "vosk-model-small-ru-0.22",
        "url": "https://alphacephei.com/vosk/models/vosk-model-small-ru-0.22.zip",
    },
    "en": {
        "dir": "vosk-model-small-en-us-0.15",
        "url": "https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip",
    },
}

_models: dict[str, Model] = {}


def _registry_key(lang: str = "ru") -> str:
    if lang != "ru":
        return lang
    return "ru-large" if VOSK_MODEL == "large" else "ru-small"


def get_model_path(lang: str = "ru") -> Path:
    key = _registry_key(lang)
    if key not in MODEL_REGISTRY:
        raise ValueError(f"Unknown language: {lang}")
    return MODELS_DIR / MODEL_REGISTRY[key]["dir"]


def model_available(lang: str = "ru") -> bool:
    key = _registry_key(lang)
    if key not in MODEL_REGISTRY:
        return False
    path = get_model_path(lang)
    if not path.is_dir():
        return False
    return (path / "am").is_dir() or (path / "graph").is_dir()


def load_model(lang: str = "ru") -> Model:
    key = _registry_key(lang)
    if key not in MODEL_REGISTRY:
        raise ValueError(f"Unknown language: {lang}")
    if key not in _models:
        path = get_model_path(lang)
        if not model_available(lang):
            raise FileNotFoundError(
                f"Vosk {lang} model not found at {path}. "
                "Run scripts/download-models.sh from the project root."
            )
        _models[key] = Model(str(path))
    return _models[key]


class VoskEngine:
    """Streaming speech recognition for one Vosk language model."""

    def __init__(self, lang: str = "ru", sample_rate: int = 16000) -> None:
        self.lang = lang
        self.sample_rate = sample_rate
        self._recognizer = KaldiRecognizer(load_model(lang), sample_rate)
        self._recognizer.SetWords(True)

    def reset(self) -> None:
        self._recognizer = KaldiRecognizer(load_model(self.lang), self.sample_rate)
        self._recognizer.SetWords(True)

    def accept_waveform(self, pcm_bytes: bytes) -> tuple[str | None, str | None]:
        """
        Process PCM chunk. Returns (partial_text, final_text).
        Only one of partial/final may be set per call.
        """
        if self._recognizer.AcceptWaveform(pcm_bytes):
            result = json.loads(self._recognizer.Result())
            text = (result.get("text") or "").strip()
            return None, text if text else None

        partial = json.loads(self._recognizer.PartialResult())
        text = (partial.get("partial") or "").strip()
        return text if text else None, None

    def finalize(self) -> str | None:
        result = json.loads(self._recognizer.FinalResult())
        text = (result.get("text") or "").strip()
        return text if text else None
