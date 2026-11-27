# XR Letter Studio
- Original index.html is unchanged.
- Six encrypted letters and encrypted studio index are deployed under letters/data. Individual URLs use random id + AES-256-GCM key in the fragment; the private studio URL uses #studio=<key>. Do not share the studio URL, token, backup, or other recipients' links.
- First load on the private studio URL imports all six. Draft edits are stored locally in IndexedDB; published values are fetched for missing drafts. To reset a browser's local drafts, back them up and clear this site's storage.
- Marker photo is a perspective-rectified, lighting-normalized, 300x386 approximation from the supplied paper photo. Occluded edges were filled by reflection. Real-world tracking quality is not established; replace with a sharp straight-on photo of the bare flat letter. Up to 4 same-aspect marker images per letter; add/remove/replace from studio. If none, paper preview remains.
- Reader compiles marker data in browser on AR start. Letter appears one character at a time after target detection; pause on lost target, then resume. Preview can animate without camera. Uses existing Zen Kurenaido font.
- GitHub Pages is static. To publish edits from studio, enter a fine-grained PAT limited to this repository with Contents read/write. It is held only in page memory and sent only to GitHub API; do not put it in source or chat. Alternatively download encrypted JSON and upload it to letters/data. GitHub Pages deployment follows commit. NFC link stays the same. New letters require the private studio URL and direct publish to update the encrypted studio index.
- No device camera test was performed here. Anyone holding a reader link can decrypt that letter; possession of the studio link permits reading all six. Git retains old ciphertext revisions. No tracking/analytics.

## Shared and personal markers
- Shared marker list is stored at letters/data/master-markers.json, public image assets only (no letters or keys). In the Studio use the shared controls and publish once; every reader with shared markers enabled fetches the current list. Personal images and per-letter shared-marker toggle are encrypted in each letter. Up to four of each. Different aspect ratios render without stretching, but use matching rule positions to align text.
- Playback slider 0.5–2.5× affects character, punctuation and line delays; applies to preview and AR, stored in each encrypted letter on publish. Existing individual links unchanged.

## Camera / paper geometry update
The default Daiso sheet has 15 ruled lines. New source image is rectified from IMG_2983, with IMG_2984 used to confirm rule positions; IMG_2985 is partly out of frame and not used as a full image target. Geometry mode detects a bright convex quadrilateral and the expected rule profile and uses a projective CSS matrix. Dark contrasting surfaces and all four visible corners are recommended. It is not a security check or a universal image recognizer. Image tracking remains separately available. The editor preserves content during layout reset and ignores blank-space taps. Physical mobile-camera behavior still needs testing.

## v6 reliability fixes
- Display/preview uses a separately stored full-color rectified photograph (440×566 WebP); default marker compilation also uses this source rather than the old highly compressed monochrome file. No paper background is painted in live AR.
- Paper recognition combines several chroma masks, multiple luminance thresholds and local line contrast. The last pose is a candidate only if revalidated in the current frame. Photos 2983/2984 and screenshot 2988 were tested at 640-pixel working scale; photo 2985 is cropped and rejected.
- IME composition never rewrites the focused row input; row and bulk edits synchronize, pending bulk edits are explicit and cannot be accidentally published. Local draft saves are serialized/coalesced.
- Publish verifies the GitHub contents readback, then separately compares the deployed decrypted letter and studio index. The verify button can check Pages later without a GitHub token. Existing keys and ciphertext files are not modified by this software update.

## v7 unified reader and image saving
- One reader button. For the default Daiso marker, geometry detection is tried first; if it has not acquired a target after 8.5 seconds, it stops that camera session and tries image tracking. Other marker configurations start image tracking directly. The two engines are not run concurrently. Live mobile switching still needs testing.
- Preview is centered in the visible viewport. On completion an actual full-resolution PNG image (1800 px wide) replaces the canvas, supporting native long-press saving. Save button uses file sharing where supported, otherwise download; the saved image always contains the entire letter. No image is uploaded. Existing URL and encrypted data unchanged.
- Token creation instructions link to GitHub's fine-grained PAT page. Limit the token to XR72nd_Letter, Contents read/write, short expiry.
