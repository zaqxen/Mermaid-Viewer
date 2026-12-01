# Swimlane diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
swimlane-beta
  subgraph Customer
    A[Submit request]
    D[Receive result]
  end
  subgraph Service
    B[Validate]
    C[Process]
  end
  A --> B
  B --> C
  C --> D
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
