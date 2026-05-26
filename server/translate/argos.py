from __future__ import annotations

_translator = None
_initialized = False


def _ensure_packages() -> None:
    global _initialized
    if _initialized:
        return

    import argostranslate.package
    import argostranslate.translate

    argostranslate.package.update_package_index()
    installed = argostranslate.package.get_installed_packages()
    has_ru_en = any(
        pkg.from_code == "ru" and pkg.to_code == "en" for pkg in installed
    )

    if not has_ru_en:
        available = argostranslate.package.get_available_packages()
        pkg = next(
            (p for p in available if p.from_code == "ru" and p.to_code == "en"),
            None,
        )
        if pkg is None:
            raise RuntimeError(
                "Argos Translate ru→en package not found. Run scripts/download-models.sh."
            )
        download_path = pkg.download()
        argostranslate.package.install_from_path(download_path)

    _initialized = True


def get_translator():
    global _translator
    import argostranslate.translate

    _ensure_packages()
    if _translator is None:
        _translator = argostranslate.translate.get_translation_from_codes("ru", "en")
    return _translator


def warmup() -> None:
    translate_ru_en("привет")


def translate_ru_en(text: str) -> str:
    text = text.strip()
    if not text:
        return ""
    return get_translator().translate(text)
