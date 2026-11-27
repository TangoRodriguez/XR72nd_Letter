# XR Letter Studio
Existing /index.html remains unchanged.
- Studio: /letters/?edit=1
- Reader: /letters/#<random id>.<AES key>
- Marker image: full, flat print design, sufficient asymmetric high-contrast details distributed around edges. Upload in Studio; click/drag each horizontal line on canvas; coordinates normalized to image. No printed body required.
- Drafts stored in IndexedDB on current browser. Private backup includes keys and plaintext: do not commit it. No admin authentication/server; other browsers have separate local drafts.
- Preview compiles MindAR 1.2.5 in browser, camera needs HTTPS and user permission. For release, export encrypted JSON and upload only that file to letters/data/ in GitHub main. Wait for Pages deployment then test exact reader URL on phone before writing to NFC. Same id/key for revisions; replace same file. Link is bearer access, anyone with full URL can read it, and old encrypted revisions remain in Git history. No plaintext recipient or text in Git.
- Existing font Zen Kurenaido via same Google Fonts stylesheet. Canvas rendering shared by editor and viewer. AR plane matches target image aspect ratio. No camera uploads. External CDN/font assets need network.
- Real marker and mobile validation pending. Use a flat print; a photo with perspective, crop or border mismatch will cause displacement. For long letters use multiple separate sheets/links or reduce content; check line overlap and edge overflow in preview.
