package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestJapaneseDefaultAndLanguageOverrides(t *testing.T) {
	path := filepath.Join(t.TempDir(), "config.json")
	t.Setenv("ARTEX_CONFIG", path)
	t.Setenv("ARTEX_LANG", "")
	if got := Language(); got != "ja" {
		t.Fatalf("unconfigured language = %q, want ja", got)
	}
	if err := os.WriteFile(path, []byte(`{"language":"en"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if got := Language(); got != "en" {
		t.Fatalf("file override = %q, want en", got)
	}
	t.Setenv("ARTEX_LANG", " JA ")
	if got := Language(); got != "ja" {
		t.Fatalf("environment override = %q, want ja", got)
	}
	t.Setenv("ARTEX_LANG", "unsupported")
	if got := Language(); got != "en" {
		t.Fatalf("invalid environment should fall through to file, got %q", got)
	}
}
