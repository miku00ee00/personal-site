# Review decisions

Do not flag or fix these behaviors while the following guarantees hold.

- **Cross-tab logout.** Back may show cached dashboard content after another
  tab signs out. Logout must clear the session cookie. New dashboard reads and
  admin actions require a valid session. Public responses exclude private data.
- **Homepage drafts.** Returning after confirming “Discard unsaved homepage
  changes?” may restore the in-memory draft. Only **Save changes** persists it.
  The editor’s **Discard changes** button restores the last saved values.
- **Terminal buffers.** Leaving the terminal can discard unsaved edits. The
  editor's **Exit** and `:q` must still confirm before discarding them.
  Program changes replace the current URL without adding history entries.
