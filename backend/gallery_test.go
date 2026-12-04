package main

import (
	"encoding/json"
	"fmt"
	"testing"
)

func TestProjectGalleryValidation(t *testing.T) {
	raw := func(images any) json.RawMessage {
		value, err := json.Marshal(map[string]any{
			"id": "project", "title": "Project", "summary": "Summary",
			"category": "Backend", "imageUrl": "/media/cover.jpg", "imageUrls": images,
		})
		if err != nil {
			t.Fatal(err)
		}
		return value
	}
	_, value, err := validateDocument("project", raw([]string{"/media/one.webp", "https://example.com/two.png"}))
	if err != nil || len(value.(Project).ImageURLs) != 2 {
		t.Fatalf("gallery did not survive validation: %v", err)
	}
	for _, images := range []any{
		[]string{"javascript:alert(1)"}, []string{""},
		make([]string, 13), []any{123},
	} {
		if _, _, err := validateDocument("project", raw(images)); err == nil {
			t.Errorf("accepted invalid gallery %s", fmt.Sprint(images))
		}
	}
	_, value, err = validateDocument("project", raw(nil))
	if err != nil || value.(Project).ImageURL != "/media/cover.jpg" {
		t.Fatal("legacy cover should remain valid")
	}
}
