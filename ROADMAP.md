bad-letters — Master Build Plan

A self-hostable, single-channel, end-to-end encrypted text chat platform built for bare-TTY environments with keyboard-only TUI controls.

Locked Stack Overview

• Server (server/ — Go): Single-binary TCP server (bad-lettersd) with zero Cgo, one config.json, startup admin auth, room-scoped UUID-to-name binding, and append-only binary storage (history.db).

• Transport Core (core/ — C): Static library (libbadcore.a / badcore.h) handling POSIX TCP sockets and Big-Endian 4-byte length-prefixed framing over flat uint8_t* buffers.

• Client App (client/ — Rust): Memory-safe client (bad-letters) handling local gatekeeper auth (~/.config/bad-letters/profile.json), dual Argon2id key derivation, AES-256-GCM encryption, C FFI bindings, and a ratatui bare-TTY interface.

Phase 0: Specifications & Repo Scaffold

• [ ] 0.1 Directory & Build Layout

	• Set up server/, core/, and client/ folders at root.
	
	• Add a root Makefile to build libbadcore.a, bad-letters, and bad-lettersd.
	
• [ ] 0.2 Protocol Contract (PROTOCOL.md)

	• Define Big-Endian wire framing: [4-byte payload_len][1-byte msg_type][payload].
	
	• Define packet opcodes: 0x01 SERVER_HELLO, 0x02 AUTH_JOIN, 0x03 AUTH_RESULT, 0x04 CHAT_MSG, 0x05 HISTORY_BATCH, 0x06 SYSTEM_NOTICE, 0x07 PING/PONG.
	
	• Lock Argon2id parameters (memory, iterations, parallelism, salt sizes) for deriving Auth_Hash and Room_Key.
	
• [ ] 0.3 Agent Guidelines (AGENTS.md)

	• Document build commands, C-to-Rust FFI boundaries, and coding rules.

Phase 1: C Core Framing Engine (core/)

• [ ] 1.1 Flat FFI Header (core/badcore.h)

	• Expose strictly primitive C types (int, uint16_t, uint8_t*, size_t, ssize_t):
	
		• int bl_connect(const char* host, uint16_t port);
		
		• int bl_send_frame(int sockfd, uint8_t msg_type, const uint8_t* payload, size_t len);
		
		• ssize_t bl_recv_frame(int sockfd, uint8_t* out_type, uint8_t* out_buf, size_t max_len);
		
		• void bl_disconnect(int sockfd);
		
• [ ] 1.2 POSIX Socket & Framing Loop (core/badcore.c)

	• Loop on partial read()/write() syscalls so fragmented TCP packets never corrupt frames.
	
	• Enforce a strict 64 KB frame cap to prevent buffer overflows or memory exhaustion.
	
	• Convert lengths using htonl() / ntohl().
	
• [ ] 1.3 Loopback Unit Tests (core/test_core.c)

	• Test frame encoding, fragmented reads, and oversized-frame rejection over localhost.

Phase 2: Go Single-Config Server (server/)

• [ ] 2.1 Config & Startup Auth (server/config.go)

	• Define config.json fields (bind_addr, port, admin_pass_hash, auth_salt, e2ee_salt, room_auth_hash, history_replay_limit, max_clients).
	
	• Add --init flag to generate a fresh config.json with random salts and Argon2id hashes.
	
	• Require interactive admin password verification before listening on TCP.
	
• [ ] 2.2 Append-Only Binary Storage (server/storage.go)

	• Implement mutex-synced append-only writer for history.db.
	
	• Record layout: [4-byte record_len][8-byte unix_ts][16-byte client_uuid][1-byte name_len][display_name][12-byte nonce][ciphertext + 16-byte tag].
	
	• Build a tail-reader to fetch the last N records on join.
	
• [ ] 2.3 Room Identity Registry (server/registry.go)

	• Persist permanent client_uuid -> display_name mappings per room.
	
	• Reject duplicate display names across different UUIDs and prevent renaming.
	
• [ ] 2.4 TCP Listener & Broadcast Hub (server/hub.go, server/main.go)

	• Handle each TCP client in a dedicated goroutine.
	
	• Send SERVER_HELLO with public salts on connect; verify AUTH_JOIN before admitting to the room or sending HISTORY_BATCH.
	
	• Broadcast CHAT_MSG blobs blindly without inspecting ciphertext.

Phase 3: Rust Client, Gatekeeper & Crypto (client/)

• [ ] 3.1 C FFI Bridge (client/build.rs, client/src/ffi.rs)

	• Compile ../core/badcore.c into libbadcore.a via the cc crate.
	
	• Wrap unsafe extern "C" calls in safe Result<T, NetError> helpers.
	
• [ ] 3.2 Local Gatekeeper (client/src/profile.rs)

	• Create ~/.config/bad-letters/profile.json (0600 permissions) with local credentials, Argon2id hash, and permanent UUIDv4 on first launch.
	
	• Require local login before enabling any network operations.
	
• [ ] 3.3 Dual Key Derivation & AES-256-GCM (client/src/crypto.rs)

	• Derive Auth_Hash and Room_Key in memory from the session room password.
	
	• Encrypt messages using random 12-byte nonces and bind client_uuid + unix_ts as Additional Authenticated Data (AAD) to prevent metadata tampering.
	
	• Zeroize Room_Key from memory on disconnect or exit.
	
• [ ] 3.4 Threaded Socket Reader & Integration Test

	• Run bl_recv_frame in a dedicated background thread forwarding decoded frames over an mpsc channel so socket reads never block TUI input.
	
	• Test two local clients exchanging encrypted messages and replaying history across restarts.

Phase 4: Bare-TTY Keyboard TUI (client/src/tui/)

• [ ] 4.1 Bare-TTY Rendering (ratatui + crossterm)

	• Stick to ASCII/basic box-drawing glyphs and 16-color ANSI output for TERM=linux consoles.
	
	• Support 100% keyboard navigation (Tab, Enter, Esc, Up/Down, PageUp/PageDown, Ctrl+C/Ctrl+Q).
	
	• Strip raw control/ANSI escape sequences from incoming messages before rendering to prevent terminal injection.
	
• [ ] 4.2 TUI State Screens

	• Gatekeeper Screen: Local username and masked password unlock.
	
	• Connect Screen: Per-session host:port and room password entry (never saved to disk).
	
	• Display Name Screen: Shown once per server if client_uuid has no bound name yet.
	
	• Chat Screen: Top status bar (host, user count, E2EE indicator), scrollable message viewport ([HH:MM] <Name> text), and bottom input line.

Phase 5: Hardening & Release (v0.1.0)

• [ ] 5.1 Security & Edge-Case Audit

	• Confirm secrets (Room_Key, room password) never touch disk, logs, or shell history.
	
	• Fuzz malformed frames, oversized payloads, bad passwords, dropped connections, and truncated history.db tail records.
	
• [ ] 5.2 Packaging & Docs

	• Finalize build instructions (gcc, go, cargo) and tag v0.1.0 under AGPL-3.0.
