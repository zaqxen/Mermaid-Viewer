# Flowchart

Render-review sample for the bundled Mermaid renderer.

```mermaid
flowchart LR
  A[Request] --> B{Valid?}
  B -->|Yes| C[Process]
  B -->|No| D[Correct input]
  D --> A
  C --> E[(Database)]
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
