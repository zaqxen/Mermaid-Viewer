# C4 deployment

Render-review sample for the bundled Mermaid renderer.

```mermaid
C4Deployment
  Deployment_Node(cloud, "Cloud", "Kubernetes") {
    Deployment_Node(pod, "Application pod", "Linux") {
      Container(api, "API", "FastAPI", "Handles requests")
    }
  }
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
