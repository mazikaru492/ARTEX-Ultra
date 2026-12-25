"""言語別の静的 HTML 検査の回帰テスト。標準ライブラリのみ使用します。"""
import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location("check_web_cjk", Path(__file__).with_name("check-web-cjk.py"))
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)


class WebLanguageGuardTests(unittest.TestCase):
    def test_japanese_and_chinese_accept_han(self):
        for locale, text in [("ja", "システム設定"), ("zh", "系统设置")]:
            self.assertEqual(guard.check_html(f'<html lang="{locale}">{text}</html>', locale), [])

    def test_non_cjk_locales_still_reject_han(self):
        self.assertTrue(guard.check_html('<html lang="en">系统设置</html>', "en"))
        self.assertEqual(guard.check_html('<html lang="ko">설정</html>', "ko"), [])

    def test_mismatched_or_missing_language_fails(self):
        self.assertTrue(guard.check_html('<html lang="en">Settings</html>', "ja"))
        self.assertTrue(guard.check_html('<html>設定</html>', "ja"))

    def test_only_known_root_redirect_can_omit_language(self):
        page = '<html id="__next_error__"><script>NEXT_REDIRECT;replace;/function/tasks;307;</script></html>'
        self.assertTrue(guard.check_html(page, "ja"))
        self.assertEqual(guard.check_html(page, "ja", allow_root_redirect=True), [])
        self.assertTrue(guard.check_html('<html id="__next_error__"></html>', "ja", allow_root_redirect=True))

    def test_translation_errors_and_invalid_characters_fail_in_japanese(self):
        for bad in ["MISSING_MESSAGE", "INVALID_MESSAGE", "FORMATTING_ERROR", "\ufffd"]:
            self.assertTrue(guard.check_html(f'<html lang="ja">{bad}</html>', "ja"))


if __name__ == "__main__":
    unittest.main()
