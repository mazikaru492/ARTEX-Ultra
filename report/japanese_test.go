package report

import (
	"encoding/csv"
	"strings"
	"testing"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/Autumn-27/artex/config"
	"github.com/Autumn-27/artex/db"
)

func TestJapaneseExportsPreserveEvidence(t *testing.T) {
	previous := config.CurrentLanguage
	config.CurrentLanguage = func() string { return "ja" }
	t.Cleanup(func() { config.CurrentLanguage = previous })
	now := time.Date(2026, 12, 25, 10, 0, 0, 0, time.UTC)
	finding := &db.DBFinding{
		ID: 1, Name: "入力の検証", Summary: "確認済みの結果", Severity: "high", Status: "confirmed",
		Evidence: "raw evidence: 취약점 / 概述 / %s", Report: "保存済みの本文", CreatedAt: now,
		EvidenceVersion: 2, ReportEvidenceVersion: 1,
		TrafficBindings: []db.FindingTrafficBinding{{ID: 9, Role: "proof"}},
	}
	for name, output := range map[string]string{
		"summary": FindingsMarkdown([]*db.DBFinding{finding}, now),
		"single":  SingleFindingMarkdown(finding, now),
	} {
		for _, text := range []string{"生成日時", "証拠", "詳細レポート", "関連するトラフィック証拠", finding.Evidence, finding.Report} {
			if !strings.Contains(output, text) {
				t.Errorf("%s: missing %q", name, text)
			}
		}
		// 証拠の原文を除き、固定の見出しに韓国語を残しません。
		withoutEvidence := strings.ReplaceAll(output, finding.Evidence, "")
		for _, r := range withoutEvidence {
			if unicode.Is(unicode.Hangul, r) {
				t.Errorf("%s: untranslated template: %s", name, output)
				break
			}
		}
		if strings.Contains(output, "%!") {
			t.Errorf("%s: invalid formatting: %s", name, output)
		}
	}
	empty := Markdown(Input{Title: "検証", GeneratedAt: now})
	if !strings.Contains(empty, "今回確認された脆弱性はありません") {
		t.Fatalf("unexpected empty report: %s", empty)
	}
	data := strings.TrimPrefix(string(FindingsCSV([]*db.DBFinding{finding})), "\xEF\xBB\xBF")
	rows, err := csv.NewReader(strings.NewReader(data)).ReadAll()
	if err != nil {
		t.Fatal(err)
	}
	if rows[0][1] != "名前" || rows[0][3] != "深刻度" || rows[1][1] != finding.Name {
		t.Fatalf("unexpected Japanese CSV: %v", rows)
	}
}

func TestJapaneseFindingFilenameDoesNotSplitUTF8(t *testing.T) {
	finding := &db.DBFinding{ID: 1, Severity: "critical", Name: strings.Repeat("日本語の脆弱性", 30)}
	name := FindingFilename(finding)
	if !utf8.ValidString(name) || len(name) > 123 || strings.ContainsAny(name, "/\\") || !strings.HasSuffix(name, ".md") {
		t.Fatalf("invalid filename: %q (%d bytes)", name, len(name))
	}
}
