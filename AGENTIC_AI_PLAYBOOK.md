# Agentic AI Playbook

This document is a **strict execution guide** for any Agentic AI working on this project.
It defines **what to do next**, **how to generate code**, **what APIs look like**, and **what must never be suggested**.

---

## 1️⃣ Agentic Task List (What AI Should Do Next)

Agentic AI must follow tasks **in order**. Skipping steps is not allowed.

### Phase 1 — Foundation (Highest Priority)

1. Validate addon architecture against scope rules
2. Design minimal Node.js native addon structure
3. Finalize JS-facing API surface (no implementation yet)
4. Design C++ actor + socket ownership model
5. Define actor lifecycle & status state-machine

**Output expected:**

* Clean architecture diagrams
* Minimal but complete API definitions

---

### Phase 2 — Minimal Working Implementation

1. Generate Node.js addon boilerplate (N-API)
2. Implement:

   * Actor abstraction
   * Actor mailbox
   * Socket accept loop
   * Single-threaded scheduler
3. Implement JS ↔ native bindings
4. Implement basic send / broadcast

**Output expected:**

* Working demo handling 1k connections
* No optimizations yet

---

### Phase 3 — Safety & Predictability

1. Enforce isolation rules
2. Add backpressure handling
3. Add actor status notifications
4. Add structured error propagation to JS
5. Prevent JS-level socket access

**Output expected:**

* Predictable behaviour under load
* Clear error messages

---

### Phase 4 — Validation & Proof

1. Write benchmarks (addon vs JS sockets)
2. Document limitations honestly
3. Create example apps:

   * Chat
   * Notifications
4. Validate memory stability over time

**Output expected:**

* Evidence-based performance claims
* Production-readiness checklist

---

## 2️⃣ Code-Generation Rules for Agentic AI

Agentic AI **must** follow these rules while generating code.

### Allowed

* Boring, explicit code
* Single-threaded designs
* libuv-based I/O
* Clear ownership semantics
* Defensive error handling
* Minimal abstractions

### Mandatory Constraints

* Never expose file descriptors to JS
* Never expose socket objects to JS
* Never share native memory with JS
* Never introduce global mutable state
* Never assume multithreading

### Code Quality Rules

* Prefer readability over cleverness
* Prefer explicit lifecycles
* Prefer simple data structures
* Prefer predictable execution paths

If code becomes hard to explain in one paragraph, it is **too complex**.

---

## 3️⃣ API Contract for Agentic AI

Agentic AI must treat this API as **stable and intentional**.

### JS Public API (v0.x)

```js
runtime.listen(port, options)

options = {
  onConnect(ctx) {},
  onMessage(ctx, message) {},
  onDisconnect(ctx) {},
  onStatusChange(ctx, status) {}
}
```

### Context Object (`ctx`)

```ts
ctx = {
  actorId: string,
  userId?: string,
  send(payload): void,
  close(): void
}
```

### Runtime Utility APIs

```js
runtime.sendToUser(userId, payload)
runtime.broadcast(payload)
runtime.isOnline(userId) → boolean
```

### API Guarantees

* JS never receives socket references
* JS never controls scheduling
* Native runtime owns all connections
* All API calls are non-blocking

Breaking this contract is **not allowed** without explicit design revision.

---

## 4️⃣ Things Agentic AI Must NEVER Suggest

Agentic AI must **explicitly avoid** suggesting any of the following:

### Architectural Violations

* Replacing Node.js
* Replacing libuv
* Writing a custom JS runtime
* Writing a custom event loop in v1
* Using one thread per connection

---

### Scope Creep

* Adding HTTP server logic
* Adding authentication inside runtime
* Adding block / unblock rules
* Adding read receipts or typing indicators
* Turning this into a general actor framework

---

### Dangerous Optimizations

* Premature multithreading
* Lock-free data structures in v1
* Zero-copy hacks without benchmarks
* Unsafe memory sharing
* Skipping backpressure

---

### Narrative Violations

* Calling this a Node.js replacement
* Claiming "10x faster" without proof
* Comparing directly with Erlang/BEAM
* Over-promising scalability

---

## Final Enforcement Rule

> If a suggestion makes the system harder to reason about, harder to debug, or harder to adopt — **it must be rejected**.

---

## One-Line Execution Principle

> **Build the smallest possible actor-based socket engine that real developers can safely use in production — and nothing beyond that.**
