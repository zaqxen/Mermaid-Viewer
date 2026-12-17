# Preview controls

```mermaid
flowchart TD
    Preview[Markdown preview] --> Edit[Edit: pencil icon]
    Edit --> Source[Open Markdown source]
    Source --> Live[Preview updates as you type]
    Preview --> Menu[Appearance: ellipsis menu]
    Menu --> Theme[Auto / Dark / Light]
    Menu --> Colour[Eight colour swatches: four per row]
    Colour --> Update[Diagrams and tables update immediately]
    Preview --> Changed[File updated on disk]
    Changed --> Refresh[Preview refreshes automatically]
    Menu --> Reload[Reload preview manually]
    Reload --> Refresh
    Menu --> Font[Default / Mono font switch]
    Font --> Text[Text and tables change font]
    Menu --> Default[Set as Default Markdown Viewer]
    Default --> Set[Save Merkdown Preview as default]
    Set --> Confirm[Show confirmation even if already set]
```
