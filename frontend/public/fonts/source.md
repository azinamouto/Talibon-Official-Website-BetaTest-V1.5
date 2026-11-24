# Google Fonts declarations

`google-fonts.css` is the unmodified CSS response retrieved on 2026-11-24 from the Google Fonts stylesheet previously linked by `index.html`:

https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Montserrat:wght@700;800;900&family=Outfit:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap

The request used the modern Edge 158 user agent used by the performance lab. All 101 font-face declarations, five families, requested weights, Unicode subsets and `font-display: swap` are preserved. The 24 distinct WOFF2 URLs still point to Google's HTTPS `fonts.gstatic.com` origin. No font binaries are bundled or changed. The stylesheet now travels with the site, avoiding a separate blocking stylesheet DNS/TLS dependency; the existing font-origin preconnect remains.

Response size: 38,798 bytes. SHA-256: `c0392fe1d8e9ddb8976861fa4a0dabac5b738c53ff2d5235d36964a3e51f66c9`. The complete response, URL, headers, user agent and declarations are recorded in the pass 4 measurement evidence. A scoped Git attribute preserves this stylesheet's LF bytes across Windows checkouts. When updating fonts, retrieve and review the complete response rather than dropping subsets or changing weights. No runtime stylesheet refresh or additional cache is introduced.
