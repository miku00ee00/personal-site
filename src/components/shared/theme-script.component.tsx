import { createThemeScript } from "#lib/shared/theme/theme-script.helper";

const source = createThemeScript();
export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: source }} />;
}
