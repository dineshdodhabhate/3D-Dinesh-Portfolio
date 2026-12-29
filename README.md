# Dinesh Dodhabhate — 3D Developer Portfolio

A responsive portfolio for entry-level Java full-stack development. It includes an interactive CSS 3D project gallery, three project case studies, education, internship, certifications, social links and the uploaded résumé.

## Technologies
- HTML5 — content and semantic markup
- CSS3 — responsive layout, perspectives, transforms, cards and animation
- JavaScript (ES modules) — gallery controls, API calls, form handling and server-side application logic
- Node.js (local preview and tests); Cloudflare Worker + R2 (hosted runtime and durable storage)
- ChatGPT Sites authenticated identity (hosted owner-only editing)

Java, Tomcat, MySQL and Three.js are not required to run this portfolio. The **linked projects** have their own technology stacks.

## Run locally on Windows
1. Install Node.js LTS, if not installed: https://nodejs.org/
2. Extract the ZIP and open the Portfolio-Source-Code folder.
3. Double-click run.cmd.
4. Open http://127.0.0.1:8095/ in Chrome or Edge. Keep the terminal open.

Alternatively, open a terminal in this folder and run `node local-preview.mjs`. Stop with Ctrl+C. The local preview is deliberately read-only; it shows the default portfolio content and PDF. Live owner-only saves require the hosted platform, its authenticated headers, and the R2 storage binding.

## Main files
- public/index.html: all content and sections
- public/style.css: responsive styling and 3D visual design
- public/scene.js: interactive gallery (mouse, touch, keyboard)
- public/profile.js: load profile; owner certification, contacts and résumé forms
- worker/logic.mjs: secure hosted API routes, owner checks and file validation
- public/Dinesh-Dodhabhate-Resume.pdf: the résumé supplied by Dinesh
- public/*.png: sample project screenshots
- scripts/build.mjs: packages Worker and assets
- scripts/test.mjs: tests owner permissions, origin validation, certification edits and PDF flow
- local-preview.mjs and run.cmd: launch a read-only local demo

## Build and test
Run `node scripts/build.mjs` followed by `node scripts/test.mjs` from the extracted folder. No npm packages are required. The hosting manifest is a template; replace REPLACE_WITH_YOUR_SITE_ID when configuring a new authorized ChatGPT Site. For another hosting provider, implement equivalent server-side authentication and persistent storage, rather than trusting browser-provided identity headers. Do not expose the Worker directly without the trusted identity boundary.

## Privacy
The résumé contains personal contact information. Review it before making the repository public. The archive contains no passwords, API keys, or production storage records. The existing hosted site is unchanged.
