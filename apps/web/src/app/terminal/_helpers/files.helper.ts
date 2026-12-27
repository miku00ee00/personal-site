import {
  type LocalPath,
  paths,
} from "#modules/routes/terminal/location.helper";

export type LocalFile = Readonly<{
  kind: "local";
  key: LocalPath;
  name: string;
}>;
export type TextFile = Readonly<{
  kind: "text";
  key: string;
  name: string;
  body: string;
  write?: (text: string) => string | undefined;
}>;
export type FileContent = TextFile | LocalFile;

export const textFile = (key: string, body: string, name = key): TextFile => ({
  kind: "text",
  key,
  name,
  body,
});

export const likesText = (likes: number) =>
  `${likes.toLocaleString("en-US")} likes\n\nThanks for the love!`;
export const visitsText = (visits: number) =>
  `${visits.toLocaleString("en-US")} site visits`;

export const localFile = (key: LocalFile["key"]): LocalFile => ({
  kind: "local",
  key,
  name: key === paths.newNote ? "new.md" : key,
});

export const helpText = [
  "TREE",
  "↑ ↓ or j k   Move     g G       First / last",
  "← → or h l   Fold / expand     Enter   Open",
  ":            Shell    ?         Help",
  "bird         Play Hungry Bird    Esc   Return to tree",
  "Esc          Go back",
  "",
  "SHELL",
  "Tab          Complete a command, argument or path",
  "Tab Tab      List matching choices",
  "↑ ↓          History    Ctrl+C    Cancel",
  "Ctrl+A/E     Start/end  Ctrl+U    Erase to start",
  "Ctrl+L       Clear      Esc       Return to tree",
  "help or ?    List commands",
  "man <command> or <command> --help   Show usage",
  "bird         M toggles autoplay. Arrows or WASD steer in manual mode.",
  "login        Sign in    login --passkey    Use a passkey",
  "logout       Sign out",
  "",
  "LESS",
  "j k   Scroll    Space b   Page down / up",
  "g G   Top / end    /   Find    n N   Next / previous",
  "q     Close",
  "",
  "SETTINGS",
  "cat .env              View public NestOS settings",
  "vim .nestrc           Edit local preferences",
  "",
  "VIM",
  "Edit or i   Insert       Done or Esc   Normal",
  "h j k l   Move     /   Search    u   Undo",
  "dd   Cut line      yy  Copy line    p   Paste",
  "Save or :w   Save locally   Exit or :q   Close",
  ":wq   Save and close   :q!   Discard unsaved changes",
  "",
  "GUESTBOOK",
  "vim guestbook/new.md   Edit a local draft",
  "Publish in Vim         Review and confirm before publishing",
].join("\n");
