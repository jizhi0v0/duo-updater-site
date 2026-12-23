<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Implementation and review

- Confirm the release and source checkout before running `npm run sync` (`APP_REPO` overrides the sibling). Compare changelog and screenshot changes against that release. Check localized links and the fallback when release data is unavailable.
- For visual changes compare the reference and rendered page at the same viewport and data. Check a narrow layout, long text and the primary action with a real click. Report any unverified states.
