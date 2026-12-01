# C4 component

Render-review sample for the bundled Mermaid renderer.

```mermaid
C4Component
  Container_Boundary(api, "API") {
    Component(auth, "Authentication", "Service", "Validates users")
    Component(orders, "Orders", "Service", "Processes orders")
  }
  Rel(auth, orders, "Authorizes")
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
