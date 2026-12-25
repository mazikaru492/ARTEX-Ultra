package notify

import (
	"strings"
	"testing"
	"unicode"
)

func TestJapaneseNotificationRendering(t *testing.T) {
	previous := Lang
	Lang = func() string { return "ja" }
	t.Cleanup(func() { Lang = previous })
	message := Message{
		Items:   []Item{{Name: "検証結果", Severity: "high", VulnClass: "入力検証", Summary: "検証の要約", Assets: []string{"sandbox.example"}, FromStatus: "pending", ToStatus: "fixed", DetailURL: "https://example.com/finding/1"}},
		HomeURL: "https://example.com",
	}
	markdown, kept := markdownBody(message, 0)
	if kept != 1 {
		t.Fatalf("notification count changed: %d", kept)
	}
	for name, body := range map[string]string{
		"markdown": markdown,
		"html":     htmlBody(message, 0),
		"feishu":   feishuItemLines(message.Items[0]),
	} {
		for _, want := range []string{"状態の変更", "種類", "資産", "概要", "詳細を見る"} {
			if name == "feishu" && want == "詳細を見る" { // カードのボタンは別途描画されます。
				continue
			}
			if !strings.Contains(body, want) {
				t.Errorf("%s: missing %q in %s", name, want, body)
			}
		}
		for _, r := range body {
			if unicode.Is(unicode.Hangul, r) {
				t.Errorf("%s: untranslated notification: %s", name, body)
				break
			}
		}
	}
	message.Batch = true
	message.WindowMinutes = 10
	if title := markdownTitle(message); title != "脆弱性の要約 · 合計 1件" {
		t.Fatalf("unexpected title: %s", title)
	}
	if !strings.Contains(htmlBody(message, 0), "直近10分の新しい脆弱性 1件") {
		t.Fatal("batch introduction was not localized")
	}
}
