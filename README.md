# CHATZE LK

A dark-themed peer-to-peer chat prototype for Android.

## Current prototype
- PeerJS-based internet peer discovery/signaling.
- WebRTC data channel for direct peer messaging.
- AES-GCM message encryption using a shared secret phrase (PBKDF2 key derivation).
- Chat history stored locally on each device only.
- No central message database.

## Important limitations
This is an early prototype, not a WhatsApp replacement and not a security-audited messenger. PeerJS's public signaling service is used for connection setup; peers still need internet access and the service may be unavailable. Both users must share the same secret phrase securely. Losing that phrase means old messages cannot be decrypted. Do not use this prototype for sensitive or emergency communications.

## Build
A GitHub Actions workflow builds a debug APK on pushes to `main`. Open the repository's **Actions** tab and download the `CHATZE-LK-debug-apk` artifact after a successful run.
