import { birdIcons } from "#modules/routes/site-metadata.helper";
import { NotFoundArt } from "#site/components/ui/not-found.component";

export const metadata = { title: "404", icons: birdIcons("sleeping") };

export default function NotFound() {
  return (
    <main>
      <NotFoundArt />
    </main>
  );
}
