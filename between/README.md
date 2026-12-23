# BETWEEN — paired XR letters

This is a separate static entry point. It does not use or change the original letters studio, NFC IDs, or puzzle.
- `#demo=1&slot=a` / `#demo=1&slot=b` are local-only demonstrations. Add `&view=1` for the read-only view; do not place this demonstration link on NFC tags for actual correspondence.
- Each page has 14 directly editable lines, an optional date, independent layout settings, auto-wrapping and printable-looking preview. Drafts are local.
- The memory album supports image compression, optional dates, per-photo captions, author-scoped edits, chronological grouping and a 3-D preview. Camera AR requires three consistent detections of two neutral front-facing envelopes arranged vertically with a visible center seam. It is an optical trigger, not an access control mechanism.
- The floral paper image is cropped from the provided physical stationery, with the dark surroundings removed. The recognition worker uses geometry + color distribution + line evidence. Tracking has not been verified on physical phones. Use a dark flat surface and include all edges.
- The cloud adapter supports AES-256-GCM encrypted records, separate edit/read capability tokens and revision-based conflict detection. It is disabled until a private storage backend is provisioned; no personal content is bundled into this repository. Never put private keys, tokens, or personal photos in source.
- Camera preview works only in HTTPS environments or localhost, subject to device permissions. Photo date metadata may be unavailable and should be corrected by the owner. No manual AR unlock bypass is provided.
