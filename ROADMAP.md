bad-letters — Project Roadmap & Master Build Plan

A self-hostable, single-channel, zero-bloat, end-to-end encrypted text chat platform built for bare-TTY environments with full keyboard-only TUI controls.

Locked Architecture Overview

• Server (server/ — Go): Single-binary TCP server (bad-lettersd) with zero Cgo dependencies, single-file JSON configuration (config.json), admin startup authentication, room-scoped UUID-to-Display-Name binding, and append-only binary encrypted message storage (history.db).
• Client Core (core/ — C): Minimal static library (libbadcore.a / badcore.h) handling POSIX TCP sockets and Big-Endian 4-byte length-prefixed binary packet framing over flat uint8_t* buffers.
• Client App (client/ — Rust): Memory-safe client (bad-letters) handling local gatekeeper authentication (~/.config/bad-letters/profile.json), dual Argon2id key derivation, AES-256-GCM packet encryption/decryption, FFI bridge to libbadcore.a, and bare-TTY ratatui keyboard-only TUI.

Phase 0: Specifications & Repository Scaffold (Foundation)

Before writing application code, establish strict contracts so Go, C, and Rust modules interoperate without protocol mismatches.
• [ ] 0.1 Repository Structure Setup
	• Create server/, core/, and client/ directories at the repository root.
	• Add root Makefile or build script to compile core/ -> client/ and server/.
• [ ] 0.2 Write PROTOCOL.md (Single Source of Truth)
	• Define Big-Endian wire framing: [4-byte payload_len][1-byte msg_type][payload].
	• Define message types: 0x01 SERVER_HELLO (salts), 0x02 AUTH_JOIN (auth hash + UUID + display name), 0x03 AUTH_RESULT, 0x04 CHAT_MSG (nonce + ciphertext + GCM tag), 0x05 HISTORY_BATCH, 0x06 SYSTEM_NOTICE, 0x07 PING/PONG.
	• Define exact Argon2id parameters (memory, iterations, parallelism, salt lengths) for dual key derivation (Auth_Hash vs. Room_Key).
• [ ] 0.3 Write AGENTS.md for pi-coding-agent
	• Document build commands (go build, gcc -c, cargo build), strict FFI boundary rules, and coding constraints for gemini-3.1-flash-lite.

Phase 1: C Core Networking & Framing Engine (core/)

Build and verify the low-level transport layer in isolation before introducing Rust or encryption.
• [ ] 1.1 Define Minimal FFI Header (core/badcore.h)
	• Expose strictly flat C types (int, uint16_t, uint8_t*, size_t, ssize_t) with zero complex structs:
		• int bl_connect(const char* host, uint16_t port);
		• int bl_send_frame(int sockfd, uint8_t msg_type, const uint8_t* payload, size_t len);
		• ssize_t bl_recv_frame(int sockfd, uint8_t* out_type, uint8_t* out_buf, size_t max_len);
		• void bl_disconnect(int sockfd);
• [ ] 1.2 Implement POSIX Socket & Framing Loop (core/badcore.c)
	• Handle partial read()/write() syscall loops cleanly so fragmented TCP packets never corrupt frames.
	• Enforce maximum frame size guardrails (e.g., 64 KB cap) to prevent buffer overflows or memory exhaustion.
	• Convert 4-byte lengths strictly using htonl() / ntohl().
• [ ] 1.3 Standalone C Unit Test (core/test_core.c)
	• Verify frame encoding, decoding, partial read handling, and max-length rejection using local loopback sockets.

Phase 2: Go Single-Config Server (server/)

Build the self-hostable server capable of authenticating startups, binding room identities, broadcasting encrypted frames, and appending to history.db.
• [ ] 2.1 Single-File Config & Startup Auth (server/config.go)
	• Define config.json schema (bind_addr, port, admin_pass_hash, auth_salt, e2ee_salt, room_auth_hash, history_replay_limit, max_clients).
	• Add --init CLI flag to interactively generate a fresh config.json with random cryptographic salts and Argon2id hashes.
	• Require interactive terminal password prompt matching admin_pass_hash before binding the TCP port on startup.
• [ ] 2.2 Append-Only Binary Storage (server/storage.go)
	• Implement history.db append-only writer with mutex synchronization.
	• Binary record layout: [4-byte record_len][8-byte unix_ts][16-byte client_uuid][1-byte name_len][display_name][12-byte nonce][ciphertext + 16-byte tag].
	• Implement tail-reader to load the last N records (history_replay_limit) cleanly on client join.
• [ ] 2.3 Room Identity Registry (server/registry.go)
	• Track permanent client_uuid -> display_name mappings for the server room (persisted in a lightweight JSON/binary map or derived from history.db).
	• Reject duplicate display names claimed by different UUIDs and enforce immutable display names per UUID.
• [ ] 2.4 TCP Listener & Concurrent Broadcast Hub (server/hub.go, server/main.go)
	• Spawn a lightweight goroutine per TCP connection.
	• Send SERVER_HELLO with auth_salt and e2ee_salt immediately upon connection.
	• Verify AUTH_JOIN against room_auth_hash before registering the client in the broadcast hub or replaying HISTORY_BATCH.
	• Relay CHAT_MSG ciphertext blobs blindly to all active clients without inspecting or decrypting payloads.

Phase 3: Rust Client Core, Gatekeeper & Crypto (client/)

Connect Rust to libbadcore.a, implement local profile security, and build the end-to-end encryption pipeline.
• [ ] 3.1 Rust-to-C Build & FFI Bridge (client/build.rs, client/src/ffi.rs)
	• Compile ../core/badcore.c into libbadcore.a automatically during cargo build using the cc crate.
	• Wrap unsafe extern "C" calls in safe Rust abstractions returning Result<T, NetError>.
• [ ] 3.2 Local Profile & Gatekeeper Auth (client/src/profile.rs)
	• On first launch, prompt user to create a local username and password, generate a permanent UUIDv4, and save ~/.config/bad-letters/profile.json (0600 file permissions).
	• On subsequent launches, require local username + password verification against the stored Argon2id hash before allowing any network action.
• [ ] 3.3 Dual Key Derivation & AES-256-GCM Engine (client/src/crypto.rs)
	• Derive Auth_Hash (using auth_salt) and Room_Key (using e2ee_salt) in memory from the user-entered server password.
	• Encrypt outbound UTF-8 text with random 12-byte nonces (AES-256-GCM) and zeroize Room_Key from memory on disconnect/exit.
• [ ] 3.4 Headless CLI Integration Test
	• Connect two Rust CLI test instances to bad-lettersd over localhost, exchange encrypted messages, restart clients, and verify encrypted history replay.

Phase 4: Bare-TTY Keyboard-Only TUI (client/src/tui/)

Build the terminal user interface designed to run cleanly over raw Linux TTYs (TERM=linux) and SSH without mouse dependencies.
• [ ] 4.1 Bare-TTY Compatibility & Layout (ratatui + crossterm)
	• Use pure ASCII / basic box-drawing characters and high-contrast 16-color ANSI palette so rendering never breaks on bare Linux virtual consoles (tty1–tty6).
	• Enforce 100% keyboard-only navigation (Tab, Enter, Esc, Up/Down, PageUp/PageDown, Ctrl+C/Ctrl+Q).
• [ ] 4.2 TUI Screens & State Machine
	• Screen 1 — Local Gatekeeper: Username & masked password input to unlock local profile.
	• Screen 2 — Server Connect: Prompt for host:port and server password every session (never saved to disk).
	• Screen 3 — First-Join Display Name Prompt: Shown only if the server has no display name bound to client_uuid yet.
	• Screen 4 — Main Single-Channel Chat View:
		• Top status bar: Server address, room status, connected user count, E2EE lock indicator.
		• Scrollable message pane: [HH:MM] <DisplayName> message text with scrollback buffer.
		• Bottom input bar: Multi-character input box with cursor movement and instant send on Enter.

Phase 5: Hardening, Auditing & Release (v0.1.0)

• [ ] 5.1 Security & Edge-Case Audit
	• Verify Room_Key and server passwords are never written to disk, swap/logs, or shell history.
	• Test malformed packets, oversized frames, wrong server passwords, and abrupt client disconnects.
	• Verify corrupted/truncated tail records in history.db are handled gracefully on server startup.
• [ ] 5.2 Single-Binary Packaging & Documentation
	• Update README.md with build instructions (gcc, go, cargo), config.json setup guide, and keyboard shortcuts.
	• Tag v0.1.0 release under AGPL-3.0.
