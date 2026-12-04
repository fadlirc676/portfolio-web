package main

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/xml"
	"html/template"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
)

const (
	headStart = "<!-- portfolio-head-start -->"
	headEnd   = "<!-- portfolio-head-end -->"
	bodyStart = "<!-- portfolio-body -->"
)

var sections = []struct{ Path, Label string }{
	{"/", "Beranda"},
	{"/engineering", "Engineering"},
	{"/xr-game", "XR & Game"},
	{"/experience", "Experience"},
}

//go:embed pages.html
var pageTemplates string

var pages = template.Must(template.New("pages").Funcs(template.FuncMap{
	"image":      pageImage,
	"paragraphs": paragraphs,
	"workLink":   projectLink,
	"external":   externalLink,
	"whatsapp":   whatsappContact,
	"heroName": func(name string) [2]string {
		words := strings.Fields(name)
		split := min(len(words), 2)
		return [2]string{strings.Join(words[:split], " "), strings.Join(words[split:], " ")}
	},
	"year": func() int { return time.Now().Year() },
}).Parse(pageTemplates))

type page struct {
	Kind, Heading, Title, Description, Canonical, Image, ImageAlt, Origin string
	NoIndex                                                               bool
	Snapshot                                                              *Portfolio
	Project                                                               *Project
	Projects                                                              []Project
	CaseSections                                                          []caseSection
	Nav                                                                   []struct{ Path, Label string }
	Structured                                                            any
}

type caseSection struct {
	Heading    string
	Paragraphs []string
}

var paragraphBreak = regexp.MustCompile(`\n[\t\n ]*\n`)

func paragraphs(text string) []string {
	if strings.TrimSpace(text) == "" {
		return nil
	}
	return paragraphBreak.Split(strings.TrimSpace(strings.ReplaceAll(text, "\r\n", "\n")), -1)
}

func readCase(text string) []caseSection {
	var result []caseSection
	explicit := false
	for _, block := range paragraphs(text) {
		first, body, _ := strings.Cut(block, "\n")
		heading := strings.TrimSpace(first)
		body = strings.TrimSpace(body)
		legacy := false
		switch heading {
		case "Konteks", "Implementasi", "Fokus engineering", "Periode", "Peran", "Kontribusi", "Tentang proyek", "Kolaborasi":
			legacy = true
		}
		prefix, _ := strings.CutPrefix(heading, "## ")
		custom := prefix != heading && strings.TrimSpace(prefix) != ""
		if custom || (!explicit && legacy && body != "") {
			if custom {
				explicit = true
				heading = strings.TrimSpace(prefix)
			}
			section := caseSection{Heading: heading}
			if body != "" {
				section.Paragraphs = append(section.Paragraphs, body)
			}
			result = append(result, section)
			continue
		}
		if len(result) == 0 {
			result = append(result, caseSection{Heading: "Tentang proyek"})
		}
		last := &result[len(result)-1]
		last.Paragraphs = append(last.Paragraphs, strings.TrimSpace(block))
	}
	return result
}

func externalLink(value string) string {
	if validLink(value, false) {
		return value
	}
	return ""
}

func pageImage(value string) string {
	if mediaPattern.MatchString(value) {
		return value
	}
	return externalLink(value)
}

func absoluteImage(origin, value string) string {
	if mediaPattern.MatchString(value) {
		return origin + value
	}
	return externalLink(value)
}

func whatsappContact(p Profile) string {
	if !whatsAppPattern.MatchString(p.WhatsAppNumber) {
		return ""
	}
	message := strings.TrimSpace(p.WhatsAppMessage)
	if message == "" {
		message = "Halo, saya melihat portfolio kamu dan ingin berdiskusi lebih lanjut."
	}
	return "https://wa.me/" + p.WhatsAppNumber + "?text=" + url.QueryEscape(message)
}

func projectLink(p Project) string { return "/projects/" + url.PathEscape(p.ID) }

func projectInteractive(p Project) bool {
	if p.Collection != "" {
		return p.Collection == "xr-game"
	}
	return p.Category == "XR & simulation" || p.Category == "Game development"
}

func cleanDescription(value string) string {
	value = strings.Join(strings.Fields(value), " ")
	list := []rune(value)
	if len(list) <= 160 {
		return value
	}
	prefix := string(list[:159])
	if i := strings.LastIndex(prefix, " "); i > 0 && length(prefix[:i]) >= 120 {
		prefix = prefix[:i]
	}
	return strings.TrimSpace(prefix) + "…"
}

const profilePortrait = "/media/profile-portrait.webp"

func profileData(origin string, profile Profile) any {
	portrait := origin + profilePortrait
	person := map[string]any{
		"@id":      origin + "/#owner",
		"@type":    "Person",
		"name":     profile.Name,
		"jobTitle": profile.Role,
		"url":      origin + "/",
	}
	if profile.Intro != "" {
		person["description"] = profile.Intro
	}
	person["image"] = portrait
	var links []string
	for _, link := range []string{profile.GithubURL, profile.LinkedinURL} {
		if value := externalLink(link); value != "" {
			links = append(links, value)
		}
	}
	if len(links) > 0 {
		person["sameAs"] = links
	}
	return map[string]any{"@context": "https://schema.org", "@type": "ProfilePage", "url": origin + "/", "primaryImageOfPage": portrait, "mainEntity": person}
}

func newPage(origin, path, selection string, data Portfolio) page {
	profile := data.Profile
	p := page{
		Origin: origin, Nav: sections, Snapshot: &data,
		Canonical: origin + path, Image: absoluteImage(origin, profile.PhotoURL), ImageAlt: profile.Name,
	}
	switch path {
	case "/":
		p.Kind, p.Heading = "home", profile.Name
		p.Image, p.ImageAlt = origin+profilePortrait, "Foto "+profile.Name
		p.Title = profile.Name + " — " + profile.Role
		p.Description = profile.Intro
		for _, project := range data.Projects {
			if project.Published && project.Featured {
				p.Projects = append(p.Projects, project)
			}
		}
		sort.Slice(p.Projects, func(i, j int) bool {
			a, b := p.Projects[i], p.Projects[j]
			if a.Order != b.Order {
				return a.Order < b.Order
			}
			if a.Year != b.Year {
				return a.Year > b.Year
			}
			return a.ID < b.ID
		})
		p.Structured = profileData(origin, profile)
	case "/engineering":
		p.Kind, p.Heading = "projects", "Engineering"
		p.Title = "Engineering — " + profile.Name
		p.Description = "Proyek backend dan full-stack " + profile.Name + ", termasuk perancangan API, database, dan aplikasi web."
		for _, project := range data.Projects {
			if !projectInteractive(project) {
				p.Projects = append(p.Projects, project)
			}
		}
	case "/xr-game":
		p.Kind, p.Heading = "projects", "XR & Game"
		p.Title = "XR & Game — " + profile.Name
		p.Description = "Proyek XR dan game " + profile.Name + ", dari permainan edukasi hingga simulasi AR, VR, dan mixed reality."
		for _, project := range data.Projects {
			if projectInteractive(project) {
				p.Projects = append(p.Projects, project)
				if project.ID == selection || p.Project == nil {
					selected := project
					p.Project = &selected
				}
			}
		}
	case "/experience":
		p.Kind, p.Heading = "experience", "Experience"
		p.Title = "Experience — " + profile.Name
		p.Description = "Riwayat kerja, pengalaman, dan kontak " + profile.Name + ", " + profile.Role + "."
	default:
		for _, project := range data.Projects {
			if path != projectLink(project) {
				continue
			}
			p.Kind, p.Heading = "case", project.Title
			p.Project = &project
			p.Title = project.Title + " — " + profile.Name
			p.Description = project.Summary
			if image := absoluteImage(origin, project.ImageURL); image != "" {
				p.Image, p.ImageAlt = image, "Screenshot "+project.Title
			}
			details := project.Details
			if strings.TrimSpace(details) == "" {
				details = project.Summary
			}
			p.CaseSections = readCase(details)
			break
		}
	}
	p.Description = cleanDescription(p.Description)
	return p
}

func (s *Server) servePage(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimRight(r.URL.Path, "/")
	if path == "" {
		path = "/"
	}
	lower := strings.ToLower(path)
	if lower == "/admin" || strings.HasPrefix(lower, "/admin/") {
		s.writePage(w, r, http.StatusOK, page{Kind: "admin", Heading: "Admin portfolio", Title: "Admin — Portfolio", Origin: s.origin, NoIndex: true})
		return
	}
	known := false
	for _, section := range sections {
		if lower == section.Path {
			path = section.Path
			known = true
			break
		}
	}
	if !known && strings.HasPrefix(lower, "/projects/") {
		id := path[len("/projects/"):]
		known = idPattern.MatchString(id)
		path = "/projects/" + id
	}
	missing := page{Kind: "missing", Heading: "Halaman tidak ditemukan.", Title: "Halaman tidak ditemukan — Portfolio", Origin: s.origin, Nav: sections, NoIndex: true}
	if !known {
		s.writePage(w, r, http.StatusNotFound, missing)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 4*time.Second)
	defer cancel()
	data, err := s.db.portfolio(ctx, false)
	if err != nil {
		w.Header().Set("Retry-After", "60")
		s.writePage(w, r, http.StatusServiceUnavailable, page{Kind: "unavailable", Heading: "Portfolio sedang belum tersedia.", Title: "Portfolio — Coba lagi nanti", Nav: sections})
		return
	}
	p := newPage(s.origin, path, r.URL.Query().Get("project"), data)
	if p.Kind == "" {
		missing.Heading = "Proyek tidak ditemukan"
		missing.Title = "Proyek tidak ditemukan — Portfolio"
		missing.Snapshot = &data
		s.writePage(w, r, http.StatusNotFound, missing)
		return
	}
	if r.URL.Path != path {
		destination := url.URL{Path: path, RawQuery: r.URL.RawQuery}
		http.Redirect(w, r, destination.String(), http.StatusPermanentRedirect)
		return
	}
	s.writePage(w, r, http.StatusOK, p)
}

func (s *Server) writePage(w http.ResponseWriter, r *http.Request, status int, p page) {
	source, err := os.ReadFile(filepath.Join(s.web, "index.html"))
	if err != nil {
		http.Error(w, "Portfolio belum tersedia.", http.StatusServiceUnavailable)
		return
	}
	before, rest, startOK := strings.Cut(string(source), headStart)
	_, after, endOK := strings.Cut(rest, headEnd)
	middle, end, bodyOK := strings.Cut(after, bodyStart)
	if !startOK || !endOK || !bodyOK {
		http.Error(w, "Template portfolio belum tersedia.", http.StatusServiceUnavailable)
		return
	}

	var result bytes.Buffer
	result.WriteString(before)
	if err := pages.ExecuteTemplate(&result, "head", p); err != nil {
		http.Error(w, "Portfolio belum tersedia.", http.StatusServiceUnavailable)
		return
	}
	result.WriteString(middle)
	if err := pages.ExecuteTemplate(&result, "body", p); err != nil {
		http.Error(w, "Portfolio belum tersedia.", http.StatusServiceUnavailable)
		return
	}
	result.WriteString(end)
	if p.NoIndex {
		w.Header().Set("X-Robots-Tag", "noindex")
	}
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(status)
	if r.Method != http.MethodHead {
		_, _ = w.Write(result.Bytes())
	}
}

func (s *Server) robots(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	if r.Method != http.MethodHead {
		_, _ = w.Write([]byte("User-agent: *\nAllow: /\nSitemap: " + s.origin + "/sitemap.xml\n"))
	}
}

func (s *Server) sitemap(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 4*time.Second)
	defer cancel()
	data, err := s.db.portfolio(ctx, false)
	if err != nil {
		w.Header().Set("Retry-After", "60")
		http.Error(w, "Sitemap belum tersedia.", http.StatusServiceUnavailable)
		return
	}
	type entry struct {
		Location string `xml:"loc"`
	}
	document := struct {
		XMLName xml.Name `xml:"http://www.sitemaps.org/schemas/sitemap/0.9 urlset"`
		URLs    []entry  `xml:"url"`
	}{}
	for _, section := range sections {
		document.URLs = append(document.URLs, entry{s.origin + section.Path})
	}
	for _, project := range data.Projects {
		document.URLs = append(document.URLs, entry{s.origin + projectLink(project)})
	}
	w.Header().Set("Content-Type", "application/xml; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	if r.Method != http.MethodHead {
		_, _ = w.Write([]byte(xml.Header))
		_ = xml.NewEncoder(w).Encode(document)
	}
}
