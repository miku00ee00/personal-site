export const waitForPage = (content: HTMLElement, reveal: () => void) => {
  // A streamed loading.tsx fallback can be replaced before it ever hydrates.
  // Activity also keeps old, hidden routes in the DOM.
  const loading = () =>
    [...content.querySelectorAll("[data-page-loading]")].some(
      (node) => node.getClientRects().length > 0,
    );
  if (!loading()) {
    reveal();
    return;
  }
  const observer = new MutationObserver(() => {
    if (loading()) return;
    observer.disconnect();
    reveal();
  });
  observer.observe(content, { childList: true, subtree: true });
  return () => observer.disconnect();
};
