# Sequence diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
sequenceDiagram
  actor User
  participant App
  participant API
  User->>App: Submit
  App->>API: POST request
  activate API
  alt Valid
    API-->>App: Success
  else Invalid
    API-->>App: Validation errors
  end
  deactivate API
  App-->>User: Display result
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
