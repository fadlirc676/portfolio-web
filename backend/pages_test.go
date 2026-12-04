package main

import (
	"bytes"
	"strings"
	"testing"
)

func TestCaseStoryRendersCustomHeadings(t *testing.T) {
	project := Project{
		ID: "example", Title: "Contoh", Summary: "Ringkasan", Published: true,
		Details: "Konteks\r\nPenjelasan awal.\r\n\r\n## Kontak\r\nParagraf pertama.\r\n\r\nPeran\r\nBagian dari paragraf kedua.",
	}
	p := newPage("https://example.com", "/projects/example", "", Portfolio{Projects: []Project{project}})
	var rendered bytes.Buffer
	if err := pages.ExecuteTemplate(&rendered, "body", p); err != nil {
		t.Fatal(err)
	}
	if len(p.CaseSections) != 2 || len(p.CaseSections[1].Paragraphs) != 2 {
		t.Fatalf("unexpected sections: %#v", p.CaseSections)
	}
	if !strings.Contains(rendered.String(), `href="#case-section-1">Kontak</a>`) ||
		!strings.Contains(rendered.String(), "<h2>Kontak</h2>") {
		t.Fatal("custom heading and contents link missing from server-rendered page")
	}
}

func TestHomeIncludesEveryPublishedFeaturedProject(t *testing.T) {
	data := Portfolio{Projects: []Project{
		{ID: "four", Order: 4, Published: true, Featured: true},
		{ID: "three", Order: 3, Published: true, Featured: true},
		{ID: "draft", Order: 0, Featured: true},
		{ID: "two", Order: 2, Published: true, Featured: true},
		{ID: "one", Order: 1, Published: true, Featured: true},
		{ID: "unstarred", Order: 0, Published: true},
	}}
	featured := newPage("https://example.com", "/", "", data).Projects
	if len(featured) != 4 || featured[0].ID != "one" || featured[3].ID != "four" {
		t.Fatalf("unexpected featured projects: %#v", featured)
	}
}
