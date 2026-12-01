# C4 container

Render-review sample for the bundled Mermaid renderer.

```mermaid
C4Container
  Person(user, "Customer")
  System_Boundary(app, "Application") {
    Container(web, "Web UI", "React", "User interface")
    Container(api, "API", "FastAPI", "Business logic")
    ContainerDb(db, "Database", "MongoDB", "Storage")
  }
  Rel(user, web, "Uses")
  Rel(web, api, "Calls")
  Rel(api, db, "Reads and writes")
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
