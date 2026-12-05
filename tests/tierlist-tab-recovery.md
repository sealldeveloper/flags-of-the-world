# Multiplayer tab lifecycle recovery

## Current behaviour

Ordinary tab and application switching keeps a healthy guest transport open. In TL6, returning to a visible tab sends a new nonce-bound ping over the existing connection. The exact matching pong proves that the current host connection is still live, so the lobby, authenticated seat, ranking and transport remain unchanged.

A wrong, missing or buffered old pong cannot satisfy that probe. If the current TL6 connection does not return the exact nonce within 12 seconds, it is disconnected and the existing authenticated reconnect path resumes the saved seat. A refreshed guest attached to a pre-probe TL5 host keeps that transport and uses the existing heartbeat/closure recovery rather than imposing a response the old host cannot produce. A tab that is already disconnected retries immediately on foreground or network-online events.

The browser `freeze` and `resume` events no longer proactively detach a connection. Actual transport closure and the foreground health probe still recover genuinely dead sessions. Active pointer gestures remain cancelled on blur or hidden visibility in `tierlist/ui.mjs`, so switching away cannot leave the grid armed or commit an unfinished drag.

There is no new lobby, host-role change, protocol bump, template reset, same-name implicit takeover or authentication relaxation. TL5 and TL6 use their existing resume handshake, and running TL5 hosts remain compatible.

## Superseded forced-reconnect workaround

The earlier release forcibly replaced a guest connection after 25 seconds hidden and detached it immediately on a lifecycle freeze. That protected against a confirmed stale-green failure: buffered pre-suspension ping frames could refresh `lastSeen` after the host had already removed the old peer, leaving the guest apparently connected while edits no longer reached the host.

The current exact foreground probe preserves that safety property without replacing a connection solely because the user alt-tabbed. Buffered traffic may refresh general activity, but only the newly issued nonce can preserve the current transport after foregrounding.

## Browser harness

Playwright ordinarily forces focus and visibility for its pages. `real-chromium.cjs` therefore launches an isolated ordinary headed Chrome under Xvfb and attaches with CDP. The lifecycle harness asserts trusted hidden/visible transitions, checks that healthy guest tab switches retain the same opaque connection in process memory, and verifies every ranking move on both peers. Raw connection IDs, invites and seat capabilities are not written to evidence.

Independent-browser scenarios use distinct processes and profiles for host and guest. Explicit CDP freezing remains a controlled suspension test, not a claim about exact Memory Saver timing or physical OS sleep.

## Commands

```sh
node --test tests/tierlist-tab-recovery.test.mjs tests/tierlist-retry-recovery.test.mjs tests/tierlist-latency.test.mjs
PLAYWRIGHT_MODULE=/path/to/playwright/driver/package \
  TAB_ROUNDS=16 HIDE_SECONDS=30 SEPARATE_GUEST=1 \
  xvfb-run -a -s '-screen 0 1600x1600x24' node tests/tierlist-tab-lifecycle-browser.cjs
```

Use `FREEZE_SECONDS=45` instead of `HIDE_SECONDS` for an explicit browser lifecycle freeze. A frozen browser may genuinely lose its transport, so that scenario verifies authenticated recovery and exact board preservation rather than connection identity.

## Historical evidence

The original forced-reconnect fix was supported by:

- `/tmp/tierlist-guest-wake-diagnostic/report.json`: repeated stale Connected state, host peer removal and missed edit after a 45-second suspension.
- `/tmp/tierlist-tabs-final-verified/report.json`: 198 movements after genuine tab/view switches and explicit guest/host freezes.
- `/tmp/tierlist-hidden-independent-final/report.json`: six movements with independent browsers and ordinary 30-second hidden returns.
- `/tmp/tierlist-tabs-production-verified/report.json`: 18 production movements with independent host/guest browsers.

These files document the original failure and recovery work. New acceptance evidence must additionally prove that healthy ordinary tab switches retain their existing guest transport.
