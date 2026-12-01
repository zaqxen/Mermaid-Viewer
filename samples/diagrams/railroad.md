# Railroad diagram

Render-review sample for the bundled Mermaid renderer.

```mermaid
railroad-beta
  command = sequence(terminal("open"), nonterminal("identifier"), optional(terminal("preview")));
  identifier = choice(terminal("sample"), terminal("document"));
```

## Review checklist

- Labels are complete, readable, and inside the correct shapes.
- Layout, spacing, connections, arrows, and specialized symbols are correct.
- Check Auto, Dark, and Light themes and diagram colours.
- Check zoom, fullscreen, Copy as Code, and PNG export.
- Confirm the source stays unchanged.
