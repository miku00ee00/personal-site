import ContentPage from "../_components/content/content-page.component";
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  return <ContentPage kind="thoughts" searchParams={searchParams} />;
}
