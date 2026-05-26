import asyncio
import json
import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from config import LIVE_PUSH_INTERVAL, POLISH_ENABLED, TRANSLATOR, VOSK_MODEL
from polish.ollama import check_ollama_available, polish_english
from stt.live_session import LiveSession
from stt.vosk_engine import VoskEngine, model_available
from text.english import extract_english_words, format_ru_display
from translate import translate_ru_en, warmup_translator

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _warmup_sync() -> None:
    warmup_translator()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not model_available("ru"):
        logger.warning(
            "Vosk Russian model not installed. Run scripts/download-models.sh."
        )
    else:
        logger.info("Vosk: %s", VOSK_MODEL)
    logger.info("Mode: translator=%s | polish=%s", TRANSLATOR, POLISH_ENABLED)
    if POLISH_ENABLED and not check_ollama_available():
        from config import OLLAMA_BASE_URL

        logger.warning("Polish on but Ollama not at %s", OLLAMA_BASE_URL)
    try:
        await asyncio.to_thread(_warmup_sync)
    except Exception as exc:
        logger.warning("Warmup failed (will retry on use): %s", exc)
    yield


app = FastAPI(title="Can & String Server", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    from config import OLLAMA_BASE_URL, OLLAMA_MODEL

    return {
        "status": "ok",
        "model_ready": model_available("ru"),
        "vosk_profile": VOSK_MODEL,
        "translator": TRANSLATOR,
        "vad": False,
        "polish_enabled": POLISH_ENABLED,
        "polish_available": check_ollama_available() if POLISH_ENABLED else False,
        "ollama_model": OLLAMA_MODEL,
        "ollama_url": OLLAMA_BASE_URL,
    }


async def send_json(ws: WebSocket, payload: dict) -> None:
    await ws.send_text(json.dumps(payload, ensure_ascii=False))


def _live_payload(text_ru: str, text_en: str) -> dict:
    text_en = extract_english_words(text_en) or text_en.strip()
    text_ru = format_ru_display(text_ru)
    return {
        "type": "partial_translation",
        "textRu": text_ru,
        "textEn": text_en,
    }


@app.websocket("/ws/transcribe")
async def transcribe(ws: WebSocket):
    await ws.accept()

    if not model_available("ru"):
        await send_json(
            ws,
            {
                "type": "error",
                "message": "Vosk Russian model not found. Run scripts/download-models.sh.",
            },
        )
        await ws.close()
        return

    engine = VoskEngine("ru", sample_rate=16000)
    session = LiveSession()
    last_push = 0.0
    ready_sent = False

    async def push_live(text_ru: str, text_en: str) -> None:
        payload = _live_payload(text_ru, text_en)
        if payload["textRu"] or payload["textEn"]:
            await send_json(ws, payload)

    async def push_snapshot() -> None:
        text_ru, text_en = session.snapshot()
        await push_live(text_ru, text_en)

    async def translate_and_push_partial() -> None:
        partial_ru = session.live_ru
        if partial_ru:
            en = await asyncio.to_thread(translate_ru_en, partial_ru)
            session.set_live_en(extract_english_words(en) or en.strip())
        await push_snapshot()

    async def ingest_final(ru_raw: str) -> None:
        ru = format_ru_display(ru_raw)
        if not ru:
            return
        en = await asyncio.to_thread(translate_ru_en, ru)
        en = extract_english_words(en) or en.strip()
        session.commit_final(ru, en)
        await push_snapshot()

    try:
        while True:
            message = await ws.receive()

            if message.get("type") == "websocket.disconnect":
                break

            if "text" in message and message["text"] is not None:
                try:
                    data = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue

                if data.get("type") == "config":
                    logger.info("Client config: source=%s", data.get("source", "unknown"))
                    if not ready_sent:
                        await send_json(ws, {"type": "ready"})
                        ready_sent = True
                elif data.get("type") == "stop":
                    final_ru = engine.finalize()
                    if final_ru:
                        await ingest_final(final_ru)
                    break
                continue

            if "bytes" not in message or message["bytes"] is None:
                continue

            pcm = message["bytes"]
            if not pcm:
                continue

            if not ready_sent:
                await send_json(ws, {"type": "ready"})
                ready_sent = True

            partial_ru, final_ru = engine.accept_waveform(pcm)

            if partial_ru:
                session.update_partial(partial_ru)
                now = time.monotonic()
                if now - last_push >= LIVE_PUSH_INTERVAL:
                    last_push = now
                    try:
                        await translate_and_push_partial()
                    except Exception as exc:
                        logger.warning("Live update failed: %s", exc)

            if final_ru:
                await ingest_final(final_ru)

    except WebSocketDisconnect:
        logger.info("Client disconnected")
    except Exception as exc:
        logger.exception("WebSocket error")
        try:
            await send_json(ws, {"type": "error", "message": str(exc)})
        except Exception:
            pass
    finally:
        try:
            final_ru = engine.finalize()
            if final_ru:
                await ingest_final(final_ru)
        except Exception:
            pass
