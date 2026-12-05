# Tier List

A self-contained tierlist editor at `/tierlist/`, linked beside UNO. Images live inside browser saves, portable files and lobby transfers. There are no hosted image links, image-upload services, player accounts or discovery database. Multiplayer reuses `../uno/transport.mjs` unchanged.

## Images and files

Add image files under Images. PNG, JPEG, WebP, GIF, AVIF and BMP inputs are supported within these bounds:

- 25 MiB per source or retained encoded image
- 8,192 pixels per edge and 24 million decoded pixels
- 128 MiB expanded tierlist JSON and a 176 MiB portable-code limit
- 48 KiB per player board

Full-resolution images are never silently resized to fit a budget. Already compressed static JPEG/WebP originals are kept without another lossy encode. Ordinary opaque PNGs are compared with a full-resolution lossless WebP encoding, retaining the smaller supported file. Transparent, higher-bit-depth and colour-profiled PNGs retain their original bytes to avoid browser colour/alpha conversion or precision loss. JPEG EXIF orientation is included in dimension validation so rotated originals can retain their original bytes. Other supported formats, animated inputs and any source requiring normalization are flattened at full decoded resolution into lossless WebP or PNG. Animation is not retained. Encoded metadata is not guaranteed to survive conversion. Retained originals can include camera/location metadata, which also travels with portable files and lobby participants.

The pinned, locally vendored jSquash/libwebp encoder runs in a browser Worker with lossless mode, exact colours, full alpha quality and no near-lossless quantization. No runtime CDN is used. See `vendor/webp/SOURCE.md` for versions, integrity and licenses. If the optimizer is unavailable, a valid original is retained or a full-resolution PNG is used, never a lossy fallback. Existing JPEG/WebP files may already be smaller than any lossless re-encoding.

Each image also has a derived preview, normally at most 256 pixels and 16 KiB. Previews may use lossy compression and are deliberately separate from the original. Ranking uses previews. Double-click opens the embedded original, or the temporary preview while its original is still transferring.

Portable `TIER1.` files use lossless gzip compression and contain image bytes, previews, names, cover, source ordering, categories and rankings. Downloads use a sanitized tierlist name plus a UTC timestamp. Import creates an independent copy. Browser data can be evicted, so export important files.

Only embedded static PNG/JPEG/WebP image data is accepted in files or peer documents. SVG, external URLs, arbitrary blob URLs and remote thumbnails are rejected before fetching or rendering. Existing local saves remain compatible. Older saves containing hosted-only images are not deleted or silently downgraded to their previews, but cannot be opened as local-only tierlists. The library reports unsupported records without hiding valid local saves. Removing the old upload feature does not delete files previously hosted elsewhere.

## New blank, playlist and album tierlists

New tierlist offers Blank tierlist, YouTube playlist and Spotify album. Give it an optional custom name, or use the public collection name.

- YouTube accepts public playlist URLs, including a watch/share URL with a playlist ID. Source ordering and repeated videos are retained. Modern/legacy list layouts and continuation pages are supported. Unavailable or hidden videos are reported rather than fetched privately. Mixes, watch-later lists and private sources are not supported.
- Spotify accepts `https://open.spotify.com/album/…` URLs. Every exposed track gets its own number and name, even if the public metadata marks its audio unavailable in a region. Audio is never requested. Album artwork is read once and reused locally across track cards.
- After public metadata is read, a live card preview appears before any track images are generated. Choose background, main-text and alternate-text colours with native colour controls, or select a preview track and sample any of those colours directly from its artwork. The Spotify/YouTube label can be shown or hidden. Preview changes redraw only the one in-memory canvas; generation begins only after explicit confirmation.
- Each item becomes an embedded image with the full artwork at its supplied pixel dimensions, followed by a separate numbered title/artist caption using the selected appearance. Artwork is not resized or covered by the caption. The normal lossless image pipeline creates independent ranking previews. Item labels remain editable in Images. Captions inside generated images retain the source name from creation. The source URL stays in the description.
- YouTube tries its public maximum-resolution thumbnail, then smaller published variants only if a variant is missing. Spotify chooses the largest supplied artwork. Missing artwork produces a named text card with a notice, not a missing ranking item.
- Collections are bounded to 500 entries and the existing 128 MiB expanded tierlist limit. Incomplete or repeated pagination and oversized sources fail clearly. Nothing is saved until the complete generated tierlist is ready. Cancel or Escape stops creation without saving a partial album.

This reads public page/embed metadata, not signed-in accounts or supported streaming APIs. Provider markup can change and access may be blocked. No audio/video files or song previews are downloaded. Account tokens and browser cookies are never used or forwarded. Page scripts are treated as text and never executed. Sign-in requirements, consent pages and browser checks are not bypassed. The source websites and the read-service operator can see their network requests.

Production uses the existing restricted read Worker for `/media-import` and `/media-image`. Browser requests are GETs. The Worker may make a fixed anonymous YouTube browse request with POST to read another public metadata page, but never calls account-changing or upload APIs. Local preview uses the same parsers/read policy through a bounded Node CLI bridge, requiring Node 22+ alongside Python. Blank creation, existing generated tierlists and portable files work offline. Starting a new URL-based creation requires network access.

## Covers

Choose cover imports a file, Use an existing image selects an image from the tierlist, and Use first image resets the automatic library cover. Covers do not add ranking items or change placements. They are embedded PNG/WebP previews, limited to 256 pixels per edge and 64 KiB, and survive files, independent copies and lobby transfers.

## Editing and viewing

- Tierlist titles allow 120 characters, player/author names 40, tier names 100 and image labels 160. Labels wrap and image-name textareas grow with their contents.
- Under Images, Grid/List layouts, native dragging, touch handles and keyboard arrows change source order without changing rankings.
- Under Rank, drag to a before/after insertion marker, or select an image and choose Place here or a destination image. All moves conserve every image exactly once across tiers and Unranked.
- Rename, recolour, reorder and delete tiers with their inline controls. Deleting a tier returns its images to Unranked. At least one tier remains.
- Double-click enlargement starts at no more than half the viewport height and twice a small image's natural size. It does not fill the screen by default. Wheel zoom is continuous and cursor-anchored, with panning, touch pinch, keyboard zoom and Escape/outside-click dismissal. A preview upgrades to its original without jumping the current zoom geometry.

## Preview-first multiplayer

New `TL6.` invitations use protocol 6 and normally remain 91 characters. Running `TL5.` lobbies remain joinable and resumable after app updates: guests adapt to their host’s protocol and retain the same invite, seat and rankings. No lobby reset is required. Shared links point directly to `https://puzzle.seall.dev/tierlist/#join=…`; the complete capability stays in the URL fragment and joining does not require the optional Discord-preview Worker. Previously shared Worker landing links remain compatible. The shared UNO transport, relay allowlist, authenticated connections and 64 KiB frame bound are unchanged.

The host first sends a bounded self-contained preview tierlist. The guest decodes previews, syncs player boards and becomes Ready before original transfers start. Joining therefore does not wait for every full-resolution image. Boards, activity and other players remain live while originals arrive passively.

After readiness, the guest requests one original and one 24,000-character chunk at a time. Original payloads are gzip-compressed, bounded, identified by image ID and dimensions, and SHA-256 checked before decoding and atomically replacing a preview. Progress is independent of ranking readiness. Invalid originals leave the existing preview usable rather than installing unverified data. Verified originals can be reused during an in-tab reconnect.

An open viewer upgrades automatically when its original is ready. Save-copy and full-quality portable export wait until all originals are present, so they never misrepresent a preview-only file as a complete backup. Group PNGs can use embedded previews immediately. If original transfer pauses, the lobby remains usable and the UI explains that rejoining is needed to retry. The host must remain connected to supply missing originals.

There are 16 seats including retained offline seats. Guests can resume within the session. Updated hosts also offer explicit **Take over offline ranking** for an unoccupied offline seat with the same trimmed, case-sensitive NFC name, regardless of colour, when no usable resume exists. Select a seat or join with a new one; takeover preserves its ranking and replaces its display colour with your chosen colour. This is a private invite-holder convenience, **not identity verification**. Already-loaded old hosts keep normal join/resume/edit support but cannot offer recovery. See [offline ranking recovery](OFFLINE-RANKING.md) for authority, compatibility and waiting bounds. Host reload ends a lobby. No host migration, chat, game server, discovery service or WebRTC fallback is used. Public relay connectivity, background throttling and mobile suspension remain external constraints.

The Players sidebar shows each guest's measured round-trip ping to the host in milliseconds. The host measures nonce-matched iroh probes on join and with the eight-second heartbeat, then shares those values with every participant; this is not guest-to-guest latency. The local host shows 0 ms. Unmeasured, stale (35 seconds), offline or disconnected values show — ms rather than a fabricated zero. Ping updates preserve focused sidebar controls and do not add activity events. Older clients remain compatible but cannot return the new nonce, so their ping stays unavailable until refreshed.

Each player ranks independently. Activity retains 80 bounded events, with timestamps including seconds and authenticated, clickable item/tier references. Everyone shows every player's own tiers, placements and Unranked. Chosen player colours are validated, duplicate colours are permitted, and the host controls removals.

Browsing the library or editing a local tierlist does not leave the lobby. Return to lobby restores the live view, and incoming updates never replace typed local edits. Switching browser tabs or applications also keeps a healthy guest transport instead of reconnecting solely because the page was hidden. On foreground, TL6 uses an exact nonce-bound probe; only an unanswered probe or actual transport closure uses the authenticated resume path. Refreshed guests connected to a running TL5 host retain its older heartbeat/closure recovery without requiring the old host to answer the new probe. An unfinished pointer drag is still cancelled on blur or hide so the grid cannot remain armed. Hosts see Disband lobby and guests see Leave lobby. Named copies use the immutable starting tierlist and authenticated host attribution, not another player's edited board.

## Ratings and group images

Tier dialogs offer **Exclude from group ratings** (off by default). Excluded tiers remain visible, editable and in place, but their images abstain in both rating methods; normalization counts only included tiers on each participant’s board. Boards and group images label excluded tiers without changing their colours. The optional boolean `excludeFromRatings` survives files, copies, storage and lobby snapshots. Album files remain `TIER1`/v1; missing flags mean included. Tier exclusions are available in TL6 lobbies. Refreshed guests can still join and resume existing TL5 lobbies, where this new checkbox is disabled so every participant keeps using the host’s original ratings rules. UNO transport tickets remain v5.

Unranked abstains. Each eligible ready or completed-offline player contributes equally. With `T` included tiers and zero-based included-tier index `t`, tier-only score is `1 - t/(T-1)`, or `0.5` for one tier. Including left-to-right order uses `1 - (t + (i+0.5)/n)/T`. Ties within a small tolerance are explicit, with vote counts and expandable tied results.

Group image freezes the current lobby and creates both light/dark PNGs locally at 3× density (nine times the previous pixel count for ordinary lobbies). Item artwork is decoded from available originals at output density, rather than capped at 56-pixel thumbnails. The dialog shows the actual PNG dimensions; download the PNG and zoom in to read individual rankings, since fitted previews and messaging apps may shrink it. While guest originals are still loading, those items use previews with an explicit notice.

Exports include all players, categories, exact placements, Unranked, both summaries and app branding. No screenshot or upload service is used. Output is bounded to 64 million pixels and 30,000 pixels per edge; large exports adapt their density without shrinking below the logical layout. Larger lobbies fail clearly rather than dropping content or producing unreadable downscaled ratings. Themes render sequentially and canvases are released after encoding. Filenames include UTC time and theme. Object URLs and image resources are cleaned up after use.

## TierMaker imports

Paste one or more public HTTPS TierMaker create/category/list URLs, one per line. Sources are preflight-validated and canonical duplicates are removed. Templates import sequentially, with one full-resolution image processed at a time per template to bound memory, retaining source order and any exposed saved-list categories/placements. All image bytes and the first-party social/hero cover are downloaded and embedded locally. There is no image-upload step. The app preserves the resolution of the public source supplied by TierMaker without adding lossy compression, but cannot recover detail absent from that source. Previously reduced local saves need re-importing to regain detail when a better source is available.

Completed templates are saved independently. Cancellation preserves completed saves and retains unfinished URLs for retry. Missing covers warn without losing a successful image import. Foreign image/cover metadata is never fetched.

On `https://puzzle.seall.dev`, public reads use the separate restricted `https://puzzle-tierlist-tiermaker.my-account-306.workers.dev` Worker. The TierMaker routes accept only that production origin, exact first-party public page/image paths and internally constructed templates-v2 API requests. The separate media routes also have fixed public YouTube/Spotify metadata and artwork policies. It forwards no credentials, executes no page scripts, validates every redirect and has byte/deadline/rate limits. It does not store imports or accept uploads. Cloudflare and TierMaker can see their respective network requests. See `tiermaker-worker/README.md`.

GitHub Pages cannot execute Python. Local preview instead uses `server.py` for the same restricted read endpoints. Local file editing, portable imports/exports and iroh play do not depend on a TierMaker service. Provider availability and future page-format changes cannot be guaranteed.

## Development

```sh
python3 tierlist/server.py --port 18764
node --test tests/*.test.mjs
python3 tests/tiermaker-server.test.py
python3 tests/tierlist-media-server.test.py
export PLAYWRIGHT_MODULE=/path/to/playwright
export CHROMIUM_PATH=/path/to/chromium
node tests/tierlist-media.cjs
BROWSER=firefox node tests/tierlist-media.cjs
node tests/tierlist-media-live.cjs
node tests/tierlist-browser.cjs
node --test tests/tierlist-exclude-ratings.test.mjs
node tests/tierlist-exclude-ratings-browser.cjs
node tests/tierlist-sort-zoom.cjs
node tests/tierlist-states.cjs
node tests/tiermaker-batch.cjs
node tests/tierlist-cover.cjs
node tests/tierlist-progressive.cjs
BROWSER=firefox node tests/tierlist-progressive.cjs
node tests/tierlist-tools.cjs
node tests/tierlist-lobby-v2.cjs
node tests/app-update-browser.cjs
```

The shared service worker includes the browser-side lossless encoder and its WASM for offline image preparation. Transport WASM loads only when multiplayer starts. See `TESTING.md` for actual verification and remaining limits. Interface copy uses no em dashes or semicolons, without rewriting user labels or external content.
