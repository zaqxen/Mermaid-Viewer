# zaqxen Merkdown — Markdown & Mermaid Preview sample

Each diagram has its own hover menu. **Copy as Code** preserves the fence body, including its final newline. **Download as image** saves a PNG; the adjacent fullscreen icon expands the chart.

## A simple flow

```mermaid
flowchart LR
    Start[Open Markdown] --> Preview[Open Diagram Preview]
    Preview --> Switch[Switch one card]
    Switch --> Done[Keep reading]
```

This paragraph sits between the first and second diagrams. Try dragging the first diagram, then use the second card's ellipsis menu to copy its source.

## A conversation

```mermaid
sequenceDiagram
    participant Reader
    participant Preview
    Reader->>Preview: Open the document
    Preview-->>Reader: Independent diagram cards
```

The next diagram is deliberately malformed. Its error should stay inside its own card. The valid diagrams above should still work.

## An isolated error

```mermaid
flowchart LR
    A[Unclosed label --> B
```

This final paragraph must remain visible after the broken diagram. Edit prose in the source editor without saving; unchanged cards should keep their state.
