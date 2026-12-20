# Mermaid Flowchart Complete Showcase

A single-file reference demonstrating **all Mermaid flowchart features**: arrow/line types & lengths, special link ends, classic & modern node shapes, text formatting, subgraphs, directions, styling, and animations.

---

## 1. All Arrow Types & Lengths (Lengths 1, 2, and 3)

| Type | Length 1 | Length 2 | Length 3 |
| :--- | :---: | :---: | :---: |
| **Normal** | `---` | `----` | `-----` |
| **Normal with arrow** | `-->` | `--->` | `---->` |
| **Thick** | `===` | `====` | `=====` |
| **Thick with arrow** | `==>` | `===>` | `====>` |
| **Dotted** | `-.-` | `-..-` | `-...-` |
| **Dotted with arrow** | `-.->` | `-..->` | `-...->` |

```mermaid
flowchart LR
  subgraph Normal_Lines["Normal (---)"]
    direction LR
    N1[Start] --- N2[Length 1]
    N3[Start] ---- N4[Length 2]
    N5[Start] ----- N6[Length 3]
  end

  subgraph Normal_Arrows["Normal with Arrow (-->)"]
    direction LR
    NA1[Start] --> NA2[Length 1]
    NA3[Start] ---> NA4[Length 2]
    NA5[Start] ----> NA6[Length 3]
  end

  subgraph Thick_Lines["Thick (===)"]
    direction LR
    T1[Start] === T2[Length 1]
    T3[Start] ==== T4[Length 2]
    T5[Start] ===== T6[Length 3]
  end

  subgraph Thick_Arrows["Thick with Arrow (==>)"]
    direction LR
    TA1[Start] ==> TA2[Length 1]
    TA3[Start] ===> TA4[Length 2]
    TA5[Start] ====> TA6[Length 3]
  end

  subgraph Dotted_Lines["Dotted (-.-)"]
    direction LR
    D1[Start] -.- D2[Length 1]
    D3[Start] -..- D4[Length 2]
    D5[Start] -...- D6[Length 3]
  end

  subgraph Dotted_Arrows["Dotted with Arrow (-.->)"]
    direction LR
    DA1[Start] -.-> DA2[Length 1]
    DA3[Start] -..-> DA4[Length 2]
    DA5[Start] -...-> DA6[Length 3]
  end
```

---

## 2. Special Link Ends, Link Text, Chaining & Invisible Links

```mermaid
flowchart TD
  %% Link text variations
  A[Node A] -- "Text on normal link" --> B[Node B]
  B -->|"Pipe text syntax"| C[Node C]
  C -. "Dotted text" .-> D[Node D]
  D == "Thick text" ==> E[Node E]

  %% Special arrow ends
  F[Node F] --o G[Circle End]
  G --x H[Cross End]
  H o--o I[Both Circle]
  I <--> J[Bidirectional]
  J x--x K[Both Cross]

  %% Invisible link (useful for layout positioning)
  K ~~~ L[Invisible Link]

  %% Chaining & Multi-target
  M[Start] --> N[Mid 1] & O[Mid 2] --> P[Finish]
```

---

## 3. Classic Node Shapes

```mermaid
flowchart LR
  S1[Rectangle]
  S2(Rounded Edges)
  S3([Stadium Shape])
  S4[[Subroutine]]
  S5[(Database / Cylinder)]
  S6((Circle))
  S7>Asymmetric / Flag]
  S8{Rhombus / Decision}
  S9{{Hexagon}}
  S10[/Parallelogram/]
  S11[\Parallelogram Alt\]
  S12[/Trapezoid\]
  S13[\Trapezoid Alt/]
  S14(((Double Circle)))
```

---

## 4. Expanded Node Shapes (Mermaid v11.3+)

```mermaid
flowchart LR
  E1@{ shape: rect, label: "Process (rect)" }
  E2@{ shape: rounded, label: "Event (rounded)" }
  E3@{ shape: stadium, label: "Terminal (stadium)" }
  E4@{ shape: fr-rect, label: "Subprocess (fr-rect)" }
  E5@{ shape: cyl, label: "Database (cyl)" }
  E6@{ shape: diam, label: "Decision (diam)" }
  E7@{ shape: hex, label: "Prepare (hex)" }
  E8@{ shape: doc, label: "Document (doc)" }
  E9@{ shape: docs, label: "Multi-Doc (docs)" }
  E10@{ shape: cloud, label: "Cloud (cloud)" }
  E11@{ shape: bolt, label: "Comm Link (bolt)" }
  E12@{ shape: delay, label: "Delay (delay)" }
  E13@{ shape: display, label: "Display (display)" }
  E14@{ shape: trap-t, label: "Manual Op (trap-t)" }
  E15@{ shape: trap-b, label: "Priority (trap-b)" }
  E16@{ shape: odd, label: "Odd/Flag (odd)" }
```

---

## 5. Text Formatting & Markdown Strings

Use backticks inside double quotes (`` "`...`" ``) for **bold**, *italic*, line breaks, and rich text inside nodes and edge labels.

```mermaid
flowchart LR
  M1["`This is **bold**, *italic*, and a
multi-line label`"]
  M2["Plain label with <br/> HTML line break"]
  M3["Special chars: #quot;quoted#quot; &amp; (parens)"]

  M1 -->|"`**Bold** edge text`"| M2
  M2 --> M3
```

---

## 6. Subgraphs, Directions & Legacy `graph` Keyword

You can use `flowchart` (recommended) or the legacy `graph` keyword, with nested `subgraph` blocks each having their own direction (`TB`, `TD`, `BT`, `RL`, `LR`).

```mermaid
flowchart TB
  StartNode((Start)) --> SG1

  subgraph SG1["Frontend Layer (LR)"]
    direction LR
    UI[Web UI] --> API_Client[API Client]
  end

  subgraph SG2["Backend Services (TB)"]
    direction TB
    Gateway[API Gateway]

    subgraph SG2_Nested["Microservices"]
      direction LR
      Auth[Auth Service]
      Orders[Order Service]
    end

    Gateway --> Auth
    Gateway --> Orders
  end

  subgraph SG3["Data Layer (RL)"]
    direction RL
    DB[(Primary DB)] --- Cache[(Redis Cache)]
  end

  API_Client ==> Gateway
  Auth -.-> DB
  Orders -.-> DB
  Orders --> Cache
```

```mermaid
graph LR
  subgraph LeftGroup["Source System"]
    S1["Ingest"] --> S2["Transform"]
  end
  subgraph RightGroup["Target System"]
    R1["Warehouse"] ==> R2["Analytics"]
  end
  S2 -.->|"Sync"| R1
```

---

## 7. Styling, Classes & Link Styling

Apply reusable classes (`classDef`), shorthand class attachment (`:::className`), inline node styles (`style`), and index-based link styles (`linkStyle`).

```mermaid
flowchart LR
  classDef primary fill:#2563eb,stroke:#1e40af,stroke-width:2px,color:#ffffff;
  classDef warning fill:#fef3c7,stroke:#d97706,stroke-width:2px,color:#92400e;
  classDef success fill:#dcfce7,stroke:#16a34a,stroke-width:2px,color:#166534;

  A[Input]:::primary --> B{Validate?}:::warning
  B -- Yes --> C([Process]):::success
  B -- No --> D[Error Log]

  style D fill:#fee2e2,stroke:#dc2626,stroke-width:2px,stroke-dasharray: 5 5,color:#991b1b
  linkStyle 0 stroke:#2563eb,stroke-width:3px;
```

---

## 8. Edge Animations & Flow Animation

Attach an **Edge ID** (`e1@-->`) and configure `animate: true`, `animation: fast` / `slow`, or attach a CSS animation class with `classDef`.

```mermaid
flowchart LR
  %% 1. Turning animation on
  A[Client] e1@--> B[API Gateway]
  e1@{ animate: true }

  %% 2. Setting animation speed (fast / slow)
  B e2@==> C[Auth Service]
  e2@{ animation: fast }

  C e3@-.-> D[(Database)]
  e3@{ animation: slow }

  %% 3. Custom CSS classDef animation
  B e4@--> E[Cache]
  B e5@--> F[Queue]
  classDef animate stroke-dasharray: 9 5, stroke-dashoffset: 900, animation: dash 25s linear infinite;
  class e4,e5 animate
```

> **Note:** In Mermaid **v11.10+ / v12+**, edge animations (`@{ animate: true }`) and expanded shapes (`@{ shape: ... }`) render natively. If a Markdown previewer uses an older Mermaid build, test the file in the [Mermaid Live Editor](https://mermaid.live/) or update your viewer's Mermaid extension.