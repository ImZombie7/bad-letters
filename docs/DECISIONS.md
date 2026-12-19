# Decision Log

This document records project decisions for **bad-letters**. Decisions are added as the design is agreed. Undecided details must remain open rather than being silently assumed.

## Project milestones

| Milestone | Scope | Status |
|---|---|---|
| M0 | Project skeleton: server/client directories, dependencies, and entry points | Complete (locally verified by project owner) |
| M1 | Server: accept WebSocket connections and track connected clients | Planned |
| M2 | Client: connect to the server and communicate through the protocol | Planned |
| M3 | Membership: implement join, leave, and disconnect notifications | Planned |
| M4 | Messaging: relay messages between clients without echoing them to senders | Planned |
| M5 | Testing: multiple clients, invalid messages, and unexpected disconnections | Planned |

## Technology decisions

### DEC-TECH-001 — Initial technology stack

**Status:** Accepted

- Language: JavaScript
- Runtime: Node.js
- Transport: WebSocket
- Protocol: JSON
- Interface: Plain terminal
- Storage: In-memory initially

## Protocol decisions

### DEC-PROTO-001 — Message relay

**Status:** Accepted

- The sender displays their own message immediately.
- The server relays the message to all other connected members.
- The server does not echo messages to the sender.
- The server remains responsible for validating and routing messages.
- Client-side display does not imply successful delivery.

## Decision-making rule

Record each agreed design decision in this file before or as it is implemented. A planned milestone is not an implementation claim. Update statuses only when the corresponding work has actually been completed and verified.
