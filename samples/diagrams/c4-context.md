# C4 context

Render-review sample for the bundled Mermaid renderer.

```mermaid
C4Context
  Person(user, "Customer", "Uses the application")
  System(app, "Application", "Handles requests")
  System_Ext(mail, "Email", "Delivers notifications")
  Rel(user, app, "Uses")
  Rel(app, mail, "Sends messages")
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
