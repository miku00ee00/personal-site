# TODO

- [ ] Add model tool calling with the same functions and permissions as the UI.
      Start with a chat panel that stays open across navigation and can find
      and open published articles.
- [ ] Fix ignored terminal keystrokes and simplify keyboard handling.
- [ ] Improve article typography, spacing and line length on phones and desktops.
- [ ] Add reading time, topics and revision dates to article headers. Summarize long posts.
- [ ] Add filenames, optional line numbers, highlights, diffs, folding, wrapping,
      source links and copy confirmation to code blocks.
- [ ] Offer to resume long articles from a locally saved section anchor, falling
      back to scroll percentage.
- [ ] Generate desk-themed 1200 × 630 Open Graph and Twitter cards with the
      post title, topic and author.
- [ ] Search public posts and thoughts by title, excerpt and tag. Provide a visible
      trigger and Cmd/Ctrl+K. Link related posts by topic and series.
- [ ] Fix code contrast and check keyboard navigation and focus.
      Add Playwright and axe checks for both themes in CI.
- [ ] Measure direct article loads and list navigation separately. Distinguish server
      time, shared JS and prefetch traffic from transition delays.
- [ ] Profile long articles for forced layout and dropped frames before changing
      how the table of contents measures headings.
- [ ] Revisit [StyleX’s Next.js integration](https://github.com/meta/stylex/pull/2126)
      once the published PostCSS package exports the Next.js loader.
