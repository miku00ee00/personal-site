# TODO

- [ ] Document and apply conventions for variable naming and where variables
      are declared, including shared constants and state.
- [ ] Refactor the configuration system.
- [ ] Optimize data flow and caching.
- [ ] Verify [public page metadata and JSON-LD](./operations.md#public-pages),
      the sitemap and RSS feed stay consistent after publishing changes.
- [ ] Prototype an AI-native site with built-in model tool calling. Have the
      tools and UI call the same application functions with the same permissions.
      Start with finding and opening published articles in a chat panel that
      stays open across navigation.
- [ ] Refactor terminal keyboard handling and fix cases where keypresses are ignored.
- [ ] Add a link to the terminal in the site navigation.
- [ ] Make the desk lamp available to toggle on every site page.
- [ ] Refactor the loading animation when entering a page.
- [ ] Compare the [StyleX Rust plugin](https://stylexjs.com/docs/api/configuration/rust-plugin)
      with [stylex-swc-plugin](https://github.com/Dwlad90/stylex-swc-plugin) on Turbopack before removing [Babel](../apps/web/babel.config.js).
