package main

import (
	"encoding/json"
	"errors"
	"net/url"
	"regexp"
	"strings"
	"unicode/utf8"
)

type Profile struct {
	Name            string `json:"name"`
	Role            string `json:"role"`
	Headline        string `json:"headline"`
	Intro           string `json:"intro"`
	About           string `json:"about"`
	Location        string `json:"location"`
	Email           string `json:"email"`
	GithubURL       string `json:"githubUrl"`
	LinkedinURL     string `json:"linkedinUrl"`
	PhotoURL        string `json:"photoUrl"`
	Available       bool   `json:"available"`
	WhatsAppNumber  string `json:"whatsAppNumber"`
	WhatsAppMessage string `json:"whatsAppMessage"`
}
type Project struct {
	ID         string   `json:"id"`
	Title      string   `json:"title"`
	Summary    string   `json:"summary"`
	Category   string   `json:"category"`
	Collection string   `json:"collection,omitempty"`
	Year       string   `json:"year"`
	Tags       []string `json:"tags"`
	ImageURL   string   `json:"imageUrl"`
	ImageURLs  []string `json:"imageUrls,omitempty"`
	DemoURL    string   `json:"demoUrl"`
	GithubURL  string   `json:"githubUrl"`
	Details    string   `json:"details"`
	Featured   bool     `json:"featured"`
	Published  bool     `json:"published"`
	Order      int      `json:"order"`
	VideoURL   string   `json:"videoUrl"`
}
type Experience struct {
	ID        string `json:"id"`
	Company   string `json:"company"`
	Role      string `json:"role"`
	Location  string `json:"location"`
	Start     string `json:"start"`
	End       string `json:"end"`
	Details   string `json:"details"`
	Order     int    `json:"order"`
	Published bool   `json:"published"`
}
type Portfolio struct {
	Profile     Profile      `json:"profile"`
	Projects    []Project    `json:"projects"`
	Experiences []Experience `json:"experiences"`
	HasCV       bool         `json:"hasCv"`
}

var idPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,100}$`)
var mediaPattern = regexp.MustCompile(`^/media/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$`)
var yearPattern = regexp.MustCompile(`^\d{4}$`)
var monthPattern = regexp.MustCompile(`^\d{4}-(0[1-9]|1[0-2])$`)
var youtubePattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{11}$`)
var whatsAppPattern = regexp.MustCompile(`^[1-9][0-9]{7,14}$`)

func length(s string) int { return utf8.RuneCountInString(s) }
func validLink(s string, image bool) bool {
	if s == "" {
		return true
	}
	if len(s) > 2000 {
		return false
	}
	if image && mediaPattern.MatchString(s) {
		return true
	}
	u, e := url.Parse(s)
	return e == nil && (u.Scheme == "https" || u.Scheme == "http") && u.Hostname() != "" && u.User == nil
}
func youtubeID(s string) string {
	u, e := url.Parse(s)
	if e != nil || (u.Scheme != "https" && u.Scheme != "http") || u.User != nil {
		return ""
	}
	host := strings.ToLower(u.Hostname())
	id := ""
	switch host {
	case "youtu.be":
		id = strings.Trim(u.Path, "/")
	case "youtube.com", "www.youtube.com", "m.youtube.com":
		if u.Path == "/watch" {
			id = u.Query().Get("v")
		} else {
			p := strings.Split(strings.Trim(u.Path, "/"), "/")
			if len(p) == 2 && (p[0] == "embed" || p[0] == "shorts" || p[0] == "live") {
				id = p[1]
			}
		}
	}
	if youtubePattern.MatchString(id) {
		return id
	}
	return ""
}
func validateDocument(kind string, raw json.RawMessage) (string, any, error) {
	bad := errors.New("Data tidak valid. Periksa kolom dan batas panjangnya.")
	switch kind {
	case "project":
		var p Project
		if json.Unmarshal(raw, &p) != nil {
			return "", nil, bad
		}
		if !idPattern.MatchString(p.ID) || strings.TrimSpace(p.Title) == "" || length(p.Title) > 100 || strings.TrimSpace(p.Summary) == "" || length(p.Summary) > 400 || length(p.Details) > 20000 || length(p.Category) > 60 || p.Category == "" || p.Order < 0 || p.Order > 9999 || len(p.Tags) > 12 || (p.Year != "" && !yearPattern.MatchString(p.Year)) || !validLink(p.ImageURL, true) || !validLink(p.DemoURL, false) || !validLink(p.GithubURL, false) {
			return "", nil, bad
		}
		if p.Collection != "" && p.Collection != "engineering" && p.Collection != "xr-game" {
			return "", nil, bad
		}
		for _, t := range p.Tags {
			if length(t) > 40 {
				return "", nil, bad
			}
		}
		if len(p.ImageURLs) > 12 {
			return "", nil, bad
		}
		for _, image := range p.ImageURLs {
			if image == "" || !validLink(image, true) {
				return "", nil, bad
			}
		}
		if p.VideoURL != "" {
			id := youtubeID(p.VideoURL)
			if id == "" {
				return "", nil, bad
			}
			p.VideoURL = "https://www.youtube.com/watch?v=" + id
		}
		if p.Tags == nil {
			p.Tags = []string{}
		}
		return p.ID, p, nil
	case "experience":
		var e Experience
		if json.Unmarshal(raw, &e) != nil {
			return "", nil, bad
		}
		if !idPattern.MatchString(e.ID) || strings.TrimSpace(e.Company) == "" || length(e.Company) > 150 || strings.TrimSpace(e.Role) == "" || length(e.Role) > 150 || length(e.Location) > 150 || length(e.Details) > 10000 || !monthPattern.MatchString(e.Start) || (e.End != "" && (!monthPattern.MatchString(e.End) || e.End < e.Start)) || e.Order < 0 || e.Order > 9999 {
			return "", nil, bad
		}
		return e.ID, e, nil
	case "profile":
		var p Profile
		if json.Unmarshal(raw, &p) != nil {
			return "", nil, bad
		}
		if strings.TrimSpace(p.Name) == "" || length(p.Name) > 80 || p.Role == "" || length(p.Role) > 80 || p.Headline == "" || length(p.Headline) > 180 || p.Intro == "" || length(p.Intro) > 500 || p.About == "" || length(p.About) > 5000 || length(p.Location) > 80 || length(p.Email) > 254 || strings.ContainsAny(p.Email, "\r\n") || !validLink(p.PhotoURL, true) || !validLink(p.GithubURL, false) || !validLink(p.LinkedinURL, false) {
			return "", nil, bad
		}
		if (p.WhatsAppNumber != "" && !whatsAppPattern.MatchString(p.WhatsAppNumber)) || length(p.WhatsAppMessage) > 500 {
			return "", nil, errors.New("Nomor atau pesan WhatsApp tidak valid.")
		}
		return "main", p, nil
	}
	return "", nil, bad
}
