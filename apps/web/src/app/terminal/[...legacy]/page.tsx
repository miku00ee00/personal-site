import { redirectBookmark } from "#terminal/helpers/bookmark.helper";

// File, folder and shell bookmarks predate the program routes.
type Props = Readonly<{
  params: Promise<{ legacy: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

export default async function Page({ params, searchParams }: Props) {
  const { legacy } = await params;
  return redirectBookmark(legacy.join("/"), await searchParams);
}
