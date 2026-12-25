export default function Loading() {
  // Keep a layout box so waitForPage can ignore hidden routes.
  return <div data-page-loading aria-hidden="true" />;
}
