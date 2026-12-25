#!/usr/bin/env python3
"""静的 HTML の言語設定と翻訳エラーを検査します。

日本語と中国語では漢字が正常な表示なので、漢字だけを根拠に誤訳と判定しません。
その他の言語では従来の漢字検査を維持します。全言語で html lang の一致、
文字化け、next-intl のエラー表示を確認します。本文の自然さや、動的に取得する
データの言語までは保証しません。翻訳カタログは web のテストでも確認します。

実行: python3 -I scripts/check-web-cjk.py [out ディレクトリ]
NEXT_PUBLIC_LOCALE はビルド時と同じ値を指定してください。未指定時は ja です。
"""
import os
from pathlib import Path
import re
import subprocess
import sys
from html.parser import HTMLParser

LOCALES = {"en", "ko", "zh", "es", "ja"}
HAN = re.compile(r"[㐀-鿿豈-﫿\U00020000-\U0002ffff]")
ERROR_MARKERS = re.compile(r"\b(?:MISSING_MESSAGE|INVALID_MESSAGE|FORMATTING_ERROR)\b")


class LanguageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.language = None

    def handle_starttag(self, tag, attrs):
        if tag == "html":
            self.language = dict(attrs).get("lang")


def check_html(text: str, expected: str, allow_root_redirect: bool = False) -> list[str]:
    parser = LanguageParser()
    parser.feed(text)
    errors = []
    # Next.js のルートリダイレクトだけは、layout を経由しない HTML を生成します。
    root_redirect = (
        allow_root_redirect and parser.language is None
        and 'id="__next_error__"' in text
        and "NEXT_REDIRECT;replace;/function/tasks;307;" in text
    )
    if parser.language != expected and not root_redirect:
        errors.append(f"html lang={parser.language!r}（期待値: {expected}）")
    if "\ufffd" in text:
        errors.append("文字化けを示す置換文字 U+FFFD")
    markers = sorted(set(ERROR_MARKERS.findall(text)))
    if markers:
        errors.append(f"翻訳エラー: {', '.join(markers)}")
    if expected not in {"ja", "zh"} and HAN.search(text):
        errors.append("日本語・中国語以外の初期 HTML に漢字が含まれています")
    return errors


def main() -> int:
    if len(sys.argv) > 1:
        out_dir = Path(sys.argv[1]).resolve()
    else:
        root = subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip()
        out_dir = Path(root) / "web" / "out"
    raw = os.environ.get("NEXT_PUBLIC_LOCALE", "")
    expected = raw if raw in LOCALES else "ja"
    files = sorted(out_dir.rglob("*.html"))
    if not files:
        print(f"検査対象の HTML がありません: {out_dir}。先に npm run build:static を実行してください。")
        return 2
    offenders = []
    for path in files:
        try:
            errors = check_html(path.read_text(encoding="utf-8"), expected, path == out_dir / "index.html")
        except UnicodeDecodeError:
            errors = ["UTF-8 として読み取れません"]
        if errors:
            offenders.append((path.relative_to(out_dir), errors))
    print(f"HTML {len(files)}件を検査しました（言語: {expected}）。")
    for path, errors in offenders:
        print(f"  {path}: {' / '.join(errors)}")
    if offenders:
        return 1
    print("言語設定・文字コード・翻訳エラーの検査に合格しました。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
