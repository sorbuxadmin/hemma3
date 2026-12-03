# EDU preview deployment

Cloudflare Worker: edu-preview.
Branch: edu-preview.
Build: node review/build-edu-preview.cjs
Deploy: npx wrangler deploy
Candidate: 329e8ea7.
Demo-only static assets. Verify deployed URL, headers and absence of production backend connectivity before acceptance.
