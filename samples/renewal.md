# Subscription renewal

Reference flowchart for the rounded dark presentation. The source uses ordinary Mermaid rectangles and decisions; presentation styling does not change copied source.

```mermaid
flowchart TD
    Login["Company user signs in"] --> Grace{"At least 16 days overdue?"}
    Grace -->|Yes| Renew["Redirect to /renew after successful sign-in"]
    Grace -->|No| Normal["Normal access through overdue day 15"]
    Normal -->|Voluntary renewal| Renew

    Renew --> Transfer["Choose package, cycle and extra users. Transfer funds and submit the bank reference"]
    Transfer --> Report["Save pending payment and email the billing Super Admin, with the company contact copied"]
    Report --> Bank["Super Admin checks the bank deposit"]
    Cash["Company pays cash in person"] --> CheckCash["Super Admin verifies cash received"]

    Bank --> Verified{"Payment verified?"}
    CheckCash --> Verified
    Verified -->|No| Pending["Subscription stays unpaid"]
    Verified -->|Yes| Approve["Super Admin marks the unpaid subscription as paid in /subs_manage"]
    Approve --> Active["Update expiry and restore company access"]
    Active --> Notify{"Send optional confirmation?"}
    Notify -->|Yes| Email["Email the company contact"]
    Notify -->|No| Done["Renewal complete"]
    Email --> Done
```
