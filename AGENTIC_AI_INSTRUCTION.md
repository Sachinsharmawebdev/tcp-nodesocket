# Agentic AI – System Instruction Statement

## Purpose

This document defines the **exact intent, boundaries, and goals** of the project so that an Agentic AI (or any future contributor) can correctly reason, plan, and execute work **without drifting into replacement-thinking or over-engineering**.

---

## Core Intent (Non‑Negotiable)

> **This project is NOT a replacement for Node.js, Socket.IO, or any existing framework.**
> **This project is a focused, optional, actor‑based socket engine designed to help developers build safer and more predictable realtime systems.**

The primary objective is **maximum usefulness and adoption**, not ideological purity or ecosystem disruption.

---

## What We Are Building

We are building:

* A **Node.js native addon (C++)**
* Exposed as an **npm library**
* Focused specifically on:

  * Realtime sockets
  * Long‑lived connections
  * Chat, notifications, and presence systems

Key characteristics:

* One socket = one actor
* Each actor owns its state and connection
* No shared mutable memory between actors
* JavaScript never directly touches sockets
* JavaScript only makes decisions; native runtime executes them

---

## What We Are NOT Building

The system must **never evolve** into any of the following:

* A Node.js replacement
* A general‑purpose actor framework
* A custom JavaScript runtime
* A full HTTP server
* A business‑logic engine
* A policy or rules engine

If a feature does not directly improve **realtime socket safety, isolation, or predictability**, it does not belong in this project.

---

## Design Philosophy

The project follows these principles:

1. **Opinionated but optional**
   Developers should be able to adopt this library only where it makes sense (realtime workloads).

2. **Correctness over flexibility**
   The system should make incorrect usage difficult by design.

3. **Isolation by default**
   Same process is allowed. Same memory is not.

4. **JS as control plane, native code as execution plane**

5. **Incremental evolution**
   Start small, prove value, optimize later.

---

## Concurrency & Performance Model

* Single‑threaded, event‑driven I/O
* Uses OS pollers via libuv
* No thread per connection
* Tens of thousands of concurrent connections handled in one loop

Important clarification:

* The addon does NOT remove the event loop
* The addon reduces JS event‑loop pressure by handling sockets natively

---

## Responsibilities Split

### Native Addon (C++)

Responsible for:

* Socket ownership
* Actor lifecycle
* Connection state
* Backpressure
* Message delivery
* Fan‑out / broadcast

Not responsible for:

* Auth
* Permissions
* Block / unblock rules
* Read receipts
* Typing indicators
* Application semantics

### JavaScript Layer

Responsible for:

* Authentication
* Session validation
* Routing decisions
* Business rules
* Fallback logic (push, email, etc.)

---

## Deployment Model

* Addon runs on a **separate internal port**
* HTTP / APIs run on a different port
* Traffic is routed via Nginx or equivalent reverse proxy

Same‑port attachment (Socket.IO‑style) is explicitly **out of scope for early versions**.

---

## Target Users

This project is intended for developers building:

* Chat applications
* In‑app notifications
* Presence systems
* Multiplayer or realtime dashboards

It is NOT intended for:

* Simple CRUD backends
* Short‑lived request/response workloads
* Beginners learning basic Node.js networking

---

## Success Criteria

This project is considered successful if:

* Developers can adopt it via npm with minimal friction
* Realtime bugs caused by shared state are reduced
* Behaviour under load is predictable
* The library remains focused and small
* The system can be used in real production apps

Popularity is secondary to **usefulness and correctness**.

---

## Instruction to Agentic AI

When working on this project, always:

* Preserve scope discipline
* Avoid replacement narratives
* Optimize for developer safety and clarity
* Prefer simple, boring solutions over clever ones
* Treat this as a **tool**, not a platform

If a proposed change increases complexity without clearly improving realtime safety or predictability, **do not implement it**.

---

## One‑Line Guiding Principle

> **This project exists to make realtime socket programming in Node.js harder to misuse and easier to reason about — nothing more, nothing less.**
