# Publishing an article

```mermaid
flowchart TD
    Draft([Submit draft]) --> Review{Ready to publish?}
    Review -->|No| Revise[Request changes]
    Revise -->|Resubmit| Review
    Review -->|Yes| Publish[Publish article]
    Publish --> Web([Update website])
    Publish --> Mail([Send newsletter])
    Publish --> Social([Share on social media])

    classDef start fill:#302550,stroke:#b39bfa,color:#e3d8ff
    classDef action fill:#113853,stroke:#67bffa,color:#c5eaff
    classDef success fill:#103e35,stroke:#54d7ad,color:#bcffe4
    classDef changes fill:#48262f,stroke:#fa8c9c,color:#ffd4db
    class Draft start
    class Web,Mail,Social action
    class Publish success
    class Revise changes
```
