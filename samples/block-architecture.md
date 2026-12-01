## 1.1 Overall Architecture

```mermaid
block-beta
    columns 1
    block:PLATFORM
        columns 5
        PLATFORM_TITLE["EMERGENT PLATFORM (Kubernetes)"]:5
        space:5
        FRONTEND["Expo/React<br/>Native App<br/>(port 3000)"]
        space
        BACKEND["FastAPI<br/>Backend<br/>(port 8001)"]
        space
        MONGODB["MongoDB<br/>(local)<br/>(port 27017)"]
        space:5
        space:2
        INGRESS["Kubernetes<br/>Ingress<br/>/api/* → 8001<br/>/* → 3000"]
        space:2
        space:5
    end
    GAP["<br/><br/>"]
    block:EXTERNAL
        columns 5
        LEFT_ANCHOR[" "]
        space
        CENTER_ANCHOR[" "]
        space:2
        EXTERNAL_TITLE["EXTERNAL SERVICES"]:5
        space:5
        NEWS["Google News<br/>RSS (free)"]
        space
        GEMINI["Gemini 2.5<br/>Flash (AI)"]
        space
        RESEND["Resend (via Emergent)<br/>(email verification)"]
        space:5
        REVENUECAT["RevenueCat<br/>(subs)"]
        space
        APPLE["Apple App<br/>Store"]
        space
        GOOGLE["Google Play Store"]
        space:5
    end
    FRONTEND --> BACKEND
    BACKEND --> MONGODB
    BACKEND --- INGRESS
    FRONTEND --- LEFT_ANCHOR
    INGRESS -- "HTTPS (auto-SSL)" --- CENTER_ANCHOR
    classDef component fill:#27282a,stroke:#e5bf75,color:#e5bf75
    classDef boundary fill:#27282a,stroke:#e5bf75,color:#e5bf75
    classDef heading fill:transparent,stroke:transparent,color:#e5bf75
    classDef hidden fill:transparent,stroke:transparent,color:transparent
    class PLATFORM,EXTERNAL boundary
    class PLATFORM_TITLE,EXTERNAL_TITLE heading
    class FRONTEND,BACKEND,MONGODB,INGRESS component
    class NEWS,GEMINI,RESEND,REVENUECAT,APPLE,GOOGLE component
    class GAP,LEFT_ANCHOR,CENTER_ANCHOR hidden
```
