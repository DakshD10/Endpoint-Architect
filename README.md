# 🚀 Endpoint Architect  
### A Generative UI API Workspace powered by **Tambo AI**

Endpoint Architect is a **canvas-first, AI-driven API workspace** that turns any OpenAPI specification into an interactive, visual experience.

Built for the **UI Strikes Back Hackathon**, this project demonstrates how **AI can generate UI, not just text**.

---

## ✨ What is Endpoint Architect?

Endpoint Architect lets you:

- Upload or paste an **OpenAPI spec**
- Explore endpoints visually
- Execute API requests (GET / POST / DELETE)
- Use **AI chat** to:
  - call APIs
  - generate tables, charts, metrics
  - build dashboards visually
- Interact with a **persistent canvas** where AI renders UI components

> ⚠️ This is **not a chatbot**.  
> This is a **Generative UI system** where AI decides *what UI to render*.

---

## 🧠 Core Idea


The **canvas is the product**.  
Chat is only the assistant.

---

## 🧩 Key Features

### 🔹 OpenAPI Console
- Upload / paste OpenAPI JSON
- Parse endpoints automatically
- Browse paths, methods, and schemas
- Generate request forms dynamically

### 🔹 AI-Driven API Execution
- Run APIs directly from chat
- AI uses registered **tools** to execute requests
- Responses are stored globally and reused by UI

### 🔹 Generative UI Canvas
AI can render the following components into the canvas:
- `DataTable`
- `Graph`
- `MetricCard`
- `SelectForm`
- `ApiForm`
- `ApiResponseViewer`
- `EndpointList`
- `ApiSpecUploader`

### 🔹 Spec Insights (Analytics)
- View statistics about a saved API spec
- Endpoint count, HTTP method breakdown
- Usage & interaction insights
- Rendered visually using AI-chosen UI blocks

### 🔹 Persistent Workspaces
- Specs are stored in **Supabase**
- UI canvas state can be persisted per spec
- Rehydrate dashboards on reload

### 🔹 Modern UX
- Canvas-first layout
- Chat ↔ Canvas resizable panels
- Dark / Light mode
- Clean, layered UI 

---

## 🛠️ Tech Stack

- **Next.js (App Router)**
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**
- **Tambo AI (Generative UI SDK)**
- **Supabase** (spec & UI persistence)

---

## 🧠 Tambo AI Usage (Hackathon Highlight)

This project makes **heavy, intentional use of Tambo**:

- Custom **Tool Registry**
  - `executeApiRequest`
  - `getOpenApiSpec`
  - `getLastApiResponse`
  - `getSpecInsights`
- Custom **UI Component Registry**
  - Explicit Zod schemas
  - AI-chosen rendering
- Canvas-first Generative UI
- Suggested actions & next steps
- Context-aware AI responses

This directly aligns with the **“UI Strikes Back”** theme.


