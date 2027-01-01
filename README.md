bad-letters

A lightweight, text-only chat system built to run natively on bare Linux TTYs with keyboard-only TUI controls.
Note: Experimental side project under active development. Not independently audited.

Architecture & Core Design


1. Server (server/ — Go)

• Single-Config Self-Hosting: Runs from a single config.json file with zero external database dependencies.

• Startup Lock: Prompts for an admin password before binding the network port.

• Single-Room Text Focus: Strictly text-only communication in one shared channel—no media, voice, or multi-server bloat.


• Zero-Knowledge Encrypted Storage: Clients encrypt messages with AES-256-GCM before sending. The server stores raw ciphertext blobs in an append-only history.db and never holds decryption keys or plaintext.

2. Client & Local Security (core/ — C & client/ — Rust)

• Bare-TTY TUI: Built for raw Linux virtual consoles (TERM=linux) and SSH using pure ASCII/basic box drawing and full keyboard navigation.

• Local Gatekeeper: Unlocks locally on startup via a username and password checked against an Argon2id hash stored in ~/.config/bad-letters/profile.json (0600 permissions).

• Immutable Client ID: Generates a permanent local UUIDv4 on first launch to anchor identity without central login servers.

3. Session, Identity & Encryption Flow

• No Saved Server Logins: Requires entering the server address and room password on every session.

• Dual Key Derivation (Argon2id): Derives two separate keys in memory from the room password using server-provided salts—an authentication hash sent to join, and a local encryption key that never leaves the client.

• Room-Scoped Display Names: Binds a chosen Display Name permanently to your client UUID on first join to stop impersonation without collecting emails, phone numbers, or cross-server tracking.

Project Roadmap

• [ ] Phase 0: Protocol specification (PROTOCOL.md) and repo scaffolding

• [ ] Phase 1: C POSIX TCP socket & binary packet framing engine (libbadcore.a)

• [ ] Phase 2: Go single-config server with append-only encrypted history.db

• [ ] Phase 3: Rust FFI bridge, local profile gatekeeper, and Argon2id + AES-256-GCM pipeline

• [ ] Phase 4: Bare-TTY keyboard-only ratatui interface

• [ ] Phase 5: Security edge-case audit and v0.1.0 release

See `ROADMAP.md` for the full technical breakdown.

License

Licensed under AGPL-3.0.
