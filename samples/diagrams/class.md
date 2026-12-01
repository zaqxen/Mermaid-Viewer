# Class diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
classDiagram
  class Account {
    +String name
    +login() bool
  }
  class Admin {
    +approve()
  }
  class Profile
  Account <|-- Admin
  Account *-- Profile : owns
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
