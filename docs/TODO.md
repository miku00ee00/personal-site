# TODO

- [ ] Document and apply conventions for variable naming and where variables
      are declared, including shared constants and state.
- [ ] Optimize data flow and caching.
- [x] Move `modules/content/public-files.service.ts` to `services/public-files.service.ts`
      and group `modules/audio/manifest.service.ts` and `services/audio-assets.service.ts`
      under `services/audio/` as `manifest.service.ts` and `assets.service.ts`.
- [x] Verify [public page metadata and JSON-LD](./operations.md#public-pages),
      the sitemap and RSS feed stay consistent after publishing changes.
- [ ] Prototype an AI-native site with built-in model tool calling. Have the
      tools and UI call the same application functions with the same permissions.
      Start with finding and opening published articles in a chat panel that
      stays open across navigation.
- [ ] Refactor terminal keyboard handling and fix cases where keypresses are ignored.
- [x] Add a link to the terminal in the site navigation.
- [x] Link to the [GitHub repository](https://github.com/miku00ee00/personal-site) from the site.
- [ ] Expand the site's theme system.
- [x] Make the desk lamp available to toggle on every site page.
      The reading light shares the homepage lamp's setting.
- [ ] Keep the curtain on by default for link navigation. Cover the old page,
      wait only until the destination is ready, then reveal it. Consider a
      user setting to turn the curtain off.
- [x] Let post titles wrap on phones and move dates below them. Verify full
      titles at widths from 320 to 600 px and keep the desktop layout.
- [ ] Improve article readability on phones and desktops by adjusting font
      size, line length, paragraph spacing, heading spacing and page margins.
- [ ] Show estimated reading time, topics and the last revision date in the
      article header. Add a short summary for long posts.
- [ ] Add filenames, optional line numbers, highlighted lines, diffs, folding,
      wrapping and source links to code blocks. Confirm successful copies.
- [ ] Offer to resume long articles from the last reading position saved
      locally. Prefer the section anchor and fall back to scroll percentage.
- [ ] Generate a 1200 × 630 desk-themed card for each published post. Include
      the title, topic and author in Open Graph and Twitter Card previews.
- [ ] Add search for public posts and thoughts with a visible trigger and
      Cmd/Ctrl+K. Start with titles, excerpts and tags. Link related posts
      by topic and series.
- [ ] Fix contrast in code blocks and check keyboard navigation and focus.
      Add Playwright and axe checks for light and dark themes in CI.
- [ ] Honor `prefers-reduced-motion` across transitions, scrolling, desk
      interactions, cursor effects and terminal startup. Keep feedback visible.
- [ ] Reserve space for images on `/thoughts` using their intrinsic aspect
      ratios. Save dimensions on upload and backfill existing images. Verify
      that lazy-loaded images cause no layout shifts on cold mobile loads.
      In testing, reserving space for the first two images reduced CLS from
      0.109 to 0.
- [ ] Measure direct article loads and list-to-post navigation separately.
      Separate time spent waiting for content from cover and reveal durations.
      Track server response time, shared JS and prefetch traffic separately.
- [ ] Profile the article table of contents while scrolling long posts.
      Check for forced layout and dropped frames before changing how heading
      positions are measured.
- [ ] Revisit [StyleX’s Next.js integration](https://github.com/meta/stylex/pull/2126)
      once the published PostCSS package exports the Next.js loader.
