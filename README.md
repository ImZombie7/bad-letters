bad-letters

A lightweight, zero-bloat, text-only chat platform built to run natively on bare TTY with full keyboard-only TUI controls.

Architecture & Core Plan


1. Server Architecture

• Self-Hostable & Single-Config: The entire server runs from a single configuration file.
• Startup Auth: Starting the server instance requires admin authentication.
• Single-Channel Focus: Strictly text-only, single-room communication with zero multi-channel or media bloat.
• Encrypted Storage: Messages are stored server-side as AES-256 encrypted blobs—the server never holds plaintext chat history.

2. Client & Local Security

• Bare-TTY TUI: Built purely for terminal environments with 100% keyboard-driven navigation.
• Local Gatekeeper Auth: Opening the client immediately prompts for a local username and password, verified against a locally stored cryptographic hash (no central login servers).
• Immutable Client UUID: On first launch, the client automatically generates a permanent, unchangeable UUID stored locally alongside the user's profile.

3. Connection, Identity & Encryption Flow

• Per-Session Connection: Joining a server requires entering the server address and server password every time (no saved server auto-logins).
• End-to-End Encryption (E2EE): All network packets and stored messages are encrypted end-to-end using keys derived from the room/server password.
• Room-Scoped Identity: On first connection to a server, the user selects a permanent Display Name. The server binds that permanent Display Name to the client's immutable UUID to prevent impersonation without collecting emails, phone numbers, or cross-server metadata.

Roadmap

• [ ] Define wire protocol & packet framing format
• [ ] Implement key derivation & AES-256-GCM encryption layer
• [ ] Build single-config server with encrypted message storage
• [ ] Build bare-TTY client with local hash gatekeeper & TUI controls
