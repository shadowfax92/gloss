package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	"gloss/internal/config"
)

func testDaemon() *Daemon {
	cfg := config.Default()
	return &Daemon{
		cfg:     &cfg,
		token:   "test-token",
		sse:     newSSEHub(),
		folders: map[string]*Folder{},
		stopCh:  make(chan struct{}),
	}
}

func tmpMarkdownDir(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, "a.md"), []byte("# hi\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	return dir
}

func authReq(method, path string) *http.Request {
	r := httptest.NewRequest(method, path, nil)
	r.Header.Set("X-Gloss-Token", "test-token")
	return r
}

func TestRemoveFolder(t *testing.T) {
	d := testDaemon()
	f, err := d.addOrGetFolder(tmpMarkdownDir(t))
	if err != nil {
		t.Fatal(err)
	}
	if len(d.folders) != 1 {
		t.Fatalf("want 1 folder, got %d", len(d.folders))
	}
	if !d.removeFolder(f.ID) {
		t.Fatal("removeFolder returned false for an existing folder")
	}
	if len(d.folders) != 0 {
		t.Fatalf("folder not removed, %d remain", len(d.folders))
	}
	// closing the watcher must end the consumeWatcher goroutine; verify done is closed
	select {
	case <-f.done:
	default:
		t.Fatal("folder done channel not closed after removeFolder")
	}
	if d.removeFolder(f.ID) {
		t.Fatal("removeFolder returned true for a missing folder")
	}
}

func TestClearFolders(t *testing.T) {
	d := testDaemon()
	if _, err := d.addOrGetFolder(tmpMarkdownDir(t)); err != nil {
		t.Fatal(err)
	}
	if _, err := d.addOrGetFolder(tmpMarkdownDir(t)); err != nil {
		t.Fatal(err)
	}
	if len(d.folders) != 2 {
		t.Fatalf("want 2 folders, got %d", len(d.folders))
	}
	d.clearFolders()
	if len(d.folders) != 0 {
		t.Fatalf("clearFolders left %d folders", len(d.folders))
	}
}

func TestDeleteFolderHTTP(t *testing.T) {
	d := testDaemon()
	h := d.routes()
	f, err := d.addOrGetFolder(tmpMarkdownDir(t))
	if err != nil {
		t.Fatal(err)
	}

	// no token -> 403
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest(http.MethodDelete, "/api/folders/"+f.ID, nil))
	if w.Code != http.StatusForbidden {
		t.Fatalf("delete without token: want 403, got %d", w.Code)
	}

	// delete existing -> 204
	w = httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodDelete, "/api/folders/"+f.ID))
	if w.Code != http.StatusNoContent {
		t.Fatalf("delete: want 204, got %d", w.Code)
	}

	// gone from the list
	w = httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodGet, "/api/folders"))
	var resp struct {
		Folders []folderSummary `json:"folders"`
	}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Folders) != 0 {
		t.Fatalf("folder still listed after delete: %+v", resp.Folders)
	}

	// delete unknown -> 404
	w = httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodDelete, "/api/folders/deadbeef0000"))
	if w.Code != http.StatusNotFound {
		t.Fatalf("delete unknown: want 404, got %d", w.Code)
	}
}

func TestClearFoldersHTTP(t *testing.T) {
	d := testDaemon()
	h := d.routes()
	if _, err := d.addOrGetFolder(tmpMarkdownDir(t)); err != nil {
		t.Fatal(err)
	}
	if _, err := d.addOrGetFolder(tmpMarkdownDir(t)); err != nil {
		t.Fatal(err)
	}

	w := httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodDelete, "/api/folders"))
	if w.Code != http.StatusNoContent {
		t.Fatalf("clear all: want 204, got %d", w.Code)
	}

	w = httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodGet, "/api/folders"))
	var resp struct {
		Folders []folderSummary `json:"folders"`
	}
	if err := json.NewDecoder(w.Body).Decode(&resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Folders) != 0 {
		t.Fatalf("clear all left %d folders", len(resp.Folders))
	}
}

// the routing change for DELETE must not break the existing tree action
func TestFolderTreeStillWorks(t *testing.T) {
	d := testDaemon()
	h := d.routes()
	f, err := d.addOrGetFolder(tmpMarkdownDir(t))
	if err != nil {
		t.Fatal(err)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, authReq(http.MethodGet, "/api/folders/"+f.ID+"/tree"))
	if w.Code != http.StatusOK {
		t.Fatalf("tree after routing change: want 200, got %d", w.Code)
	}
}
