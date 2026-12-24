# TODO

- [ ] Test [`partialPrefetching`](../next.config.mts) on and off in production builds.
      Verify [desk links](<../src/app/(site)/_components/layout/desk-navigation.component.tsx>)
      prefetch on hover and keyboard focus. Check for blank screens when opening posts and going back.
- [ ] Compare the [StyleX Rust plugin](https://stylexjs.com/docs/api/configuration/rust-plugin)
      and [stylex-swc-plugin](https://github.com/Dwlad90/stylex-swc-plugin) with Turbopack.
      Before removing [Babel](../babel.config.js), verify token aliases, PostCSS extraction,
      CSS layer order and React Compiler in development and production.
- [ ] Add [passkey sign-in](../src/app/auth/page.tsx) with [SimpleWebAuthn](https://simplewebauthn.dev/docs/).
      Enroll and revoke passkeys in the dashboard. Reuse [admin sessions](../src/lib/server/auth/session.service.ts)
      and keep `ADMIN_TOKEN` for setup and recovery. Store credentials in PostgreSQL.
      Use short-lived, single-use challenges. Check origin, RP ID and user verification
      server-side, with separate localhost and production HTTPS settings.
      Test Safari Touch ID, revocation and recovery.
