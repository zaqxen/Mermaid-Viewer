# State diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
stateDiagram-v2
  direction LR
  state "Web App\n(port 3000)" as Client
  state "API\n(port 8001)" as Server
  state "Database" as Database
  state "Worker\n(background)" as Worker
  Client --> Server
  Server --> Client
  Server --> Database
  Database --> Server
  Server --> Worker : Queue job
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
