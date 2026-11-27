# Zazzzy shop renewal

```mermaid
flowchart TD
    A["Trial or paid term is approaching expiry"] --> B["Send notice before expiry<br/>Keep the 30-day annual reminder and adopt existing Zazzzy reminders"]
    B --> C{"Does the term expire without a confirmed renewal?"}
    C -->|Yes| D["Park the shop immediately<br/>Hide it from customers and block new orders<br/>A failed payment does not extend expiry"]
    C -->|No| E["Shop continues under the paid term"]
    D --> F["Owner signs in<br/>Show the expiry notice and Renew button"]
    F --> G["Process only orders placed before expiry<br/>Handle outstanding payments and delivery updates while the shop stays offline"]
    F --> H["Owner chooses whether to renew<br/>Select monthly or annual and an available payment gateway<br/>Renewal is manual, with no automatic charge"]
    H -.-> I["OPEN · Does $40 buy one month or count toward a 12-month commitment?"]
    H -.-> J["OPEN · If a Founding 25 owner switches to monthly,<br/>can they regain the protected $400 annual rate?"]
    H -.-> K["OPEN · Does reopening require only the new term payment,<br/>or also an outstanding balance or fee?"]
    H --> L{"Renewal payment verified?"}
    L -->|No payment or failed payment| D
    L -->|Yes| M["Record the paid term"]
    M --> N["OPEN · Approve the proposed Reopen shop confirmation<br/>Show it after verified payment or at the next owner login"]
    N -->|If approved and owner confirms| O["Reopen the storefront"]
    D -->|Still parked after 90 days| P["OPEN · Can the owner reopen the same shop with its link, QR,<br/>and order history, or must they create a new shop?"]
    D -->|Still parked after 90 days| Q["OPEN · Can the owner view or export old orders, sales, and refunds<br/>without renewing, and for how long?"]

    classDef open fill:#F8D7DA,stroke:#B02A37,color:#58151C
    class I,J,K,N,P,Q open
```
