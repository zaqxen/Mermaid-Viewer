# Order journey: checkout to resolution

Explore payment retries, stock decisions, delivery branches, and returns. Change **Diagram color** or switch themes to style the default nodes. Mermaid **classDef** colors highlight successful, pending, and exception outcomes.

```mermaid
flowchart TD
    Start[Customer places an order] --> Payment{Payment confirmed?}
    Payment -->|No| Retry[Ask customer to retry payment]
    Retry --> Attempt{Try again?}
    Attempt -->|Yes| Payment
    Attempt -->|No| Cancel[Cancel unpaid order]
    Payment -->|Yes| Stock{All items in stock?}
    Stock -->|Yes| Pack[Pack the order]
    Stock -->|No| Choice{Customer preference?}
    Choice -->|Wait| Hold[Notify customer and await stock]
    Hold -.->|Stock arrives| Stock
    Choice -->|Cancel| Refund[Issue refund]
    Pack --> Method{Collection or delivery?}
    Method -->|Collection| Collect[Send collection instructions]
    Collect --> Received[Customer receives order]
    Method -->|Delivery| Ship[Dispatch and share tracking]
    Ship --> Delivered{Delivery successful?}
    Delivered -->|Yes| Received
    Delivered -->|No| Support[Arrange redelivery with customer]
    Support --> Ship
    Received --> Happy{Keep the items?}
    Happy -->|Yes| Complete[Order complete]
    Happy -->|No| Return[Review return request]
    Return --> Eligible{Return approved?}
    Eligible -->|Yes| Refund
    Eligible -->|No| Explain[Explain decision and offer support]
    Refund --> Closed[Order closed]
    Cancel --> Closed
    Explain --> Closed

    classDef success fill:#d1fae5,stroke:#047857,color:#064e3b
    classDef pending fill:#fef3c7,stroke:#b45309,color:#78350f
    classDef exception fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class Received,Complete success
    class Retry,Hold,Collect,Return pending
    class Cancel,Refund,Support,Explain exception
```

## Follow every outcome

| Scenario | Path to follow |
| --- | --- |
| Payment fails | Retry payment or cancel the unpaid order |
| Stock is unavailable | Wait for stock or request a refund |
| Order is ready | Choose collection or tracked delivery |
| Delivery fails | Arrange redelivery with customer support |
| Customer requests a return | Review eligibility, then refund or explain |

Table stripes follow the selected diagram palette. Custom node classes keep their own colors to distinguish key outcomes.
