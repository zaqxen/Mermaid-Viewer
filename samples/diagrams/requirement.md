# Requirement diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
requirementDiagram
  requirement secure_access {
    id: R1
    text: Users must authenticate
    risk: high
    verifymethod: test
  }
  element auth_service {
    type: service
  }
  auth_service - satisfies -> secure_access
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
