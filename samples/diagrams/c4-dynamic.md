# C4 dynamic

Render-review sample for the bundled Mermaid renderer.

```mermaid
C4Dynamic
  Container(web, "Web UI", "React")
  Container(api, "API", "FastAPI")
  ContainerDb(db, "Database", "MongoDB")
  Rel(web, api, "Submit order")
  Rel(api, db, "Save order")
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
