package check

import (
	"os"
	"path/filepath"
	"testing"

	v1 "github.com/matthewdeanmartin/mawkingbird/connector/gen/mawkingbird/connector/v1"
	"google.golang.org/protobuf/encoding/protojson"
)

// The web client's fixture must be valid proto JSON for this schema. Strict
// decoding fails on any field name the proto does not define, so a rename on
// either side breaks this test rather than silently dropping data.
func TestUIFixtureMatchesProto(t *testing.T) {
	path := filepath.Join("..", "..", "ui", "src", "app", "connections", "connector", "fixtures", "timeline.json")
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read UI fixture: %v", err)
	}
	var page v1.GetTimelineResponse
	if err := (protojson.UnmarshalOptions{DiscardUnknown: false}).Unmarshal(raw, &page); err != nil {
		t.Fatalf("UI fixture is not valid GetTimelineResponse JSON: %v", err)
	}
	if len(page.Posts) == 0 || page.NextCursor == "" {
		t.Fatal("fixture should carry posts and a cursor")
	}
	// The fixture deliberately contains posts the client must reject, so
	// the validator should find problems in it, and only in those posts.
	bad := map[string]bool{}
	for _, p := range page.Posts {
		if len(ValidatePost(p, 0)) > 0 {
			bad[p.Id] = true
		}
	}
	for _, id := range []string{"900", "896"} { // insecure media URL; unparseable date
		if !bad[id] {
			t.Errorf("post %s should fail validation", id)
		}
	}
	for _, id := range []string{"899", "898"} {
		if bad[id] {
			t.Errorf("post %s should pass validation: %v", id, ValidatePost(postByID(page.Posts, id), 0))
		}
	}
}

func postByID(posts []*v1.Post, id string) *v1.Post {
	for _, p := range posts {
		if p.Id == id {
			return p
		}
	}
	return nil
}
