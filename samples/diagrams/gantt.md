# Gantt chart

Render-review sample for the bundled Mermaid renderer.

```mermaid
gantt
  title Release plan
  dateFormat YYYY-MM-DD
  section Build
    Design :done, design, 2026-12-01, 3d
    Implement :active, build, after design, 5d
  section Verify
    Test :test, after build, 3d
    Release :milestone, after test, 0d
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
