"use client";

import * as stylex from "@stylexjs/stylex";
import { RotateCcw, Save } from "lucide-react";
import { createContext, type ReactNode } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import type { AudioTrack } from "#modules/audio/audio.schema";
import type { SiteConfig } from "#modules/config";
import { Button } from "#site/components/ui/button.component";

import { useHomepageEditor } from "./_components/homepage-editor.hook";
import { editorStyles as styles } from "./_components/homepage-editor.style";
import { PaperField } from "./_components/paper-field.component";
import { ProfileFields } from "./_components/profile-fields.component";
import { RecordEditor } from "./_components/record/editor.component";

const EditorContext = createContext<ReturnType<
  typeof useHomepageEditor
> | null>(null);
EditorContext.displayName = "HomepageEditorContext";

export const HomepageEditor = ({
  initial,
  children,
}: Readonly<{ initial: SiteConfig; children: ReactNode }>) => {
  const editor = useHomepageEditor(initial);
  return <EditorContext value={editor}>{children}</EditorContext>;
};

export const HomepageActions = () => {
  const editor = useRequiredContext(EditorContext);
  return (
    <>
      <Button onClick={editor.discard} disabled={!editor.dirty || editor.busy}>
        <RotateCcw size={16} aria-hidden />
        Discard changes
      </Button>
      <Button
        type="submit"
        form="homepage-editor"
        loading={editor.pending}
        disabled={!editor.dirty || editor.busy}
      >
        <Save size={16} aria-hidden />
        Save changes
      </Button>
    </>
  );
};

export const HomepageForm = ({
  children,
}: Readonly<{ children: ReactNode }>) => {
  const editor = useRequiredContext(EditorContext);
  const site = editor.draft;
  return (
    <form
      id="homepage-editor"
      noValidate
      aria-busy={editor.pending}
      onSubmit={(event) => {
        event.preventDefault();
        editor.save();
      }}
      {...stylex.props(styles.form)}
    >
      <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
        <legend {...stylex.props(styles.heading)}>Site</legend>
        {(
          [
            ["title", "Site title"],
            ["description", "Site description"],
            ["publicDescription", "Public description"],
          ] as const
        ).map(([key, label]) => (
          <PaperField
            key={key}
            label={label}
            value={site[key]}
            maxLength={4000}
            error={editor.errors[key]}
            onValueChange={(value) => editor.update({ ...site, [key]: value })}
          />
        ))}
      </fieldset>
      <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
        <legend {...stylex.props(styles.heading)}>Profile</legend>
        <ProfileFields
          site={site}
          change={editor.update}
          errors={editor.errors}
        />
      </fieldset>
      <fieldset disabled={editor.pending} {...stylex.props(styles.section)}>
        <legend {...stylex.props(styles.heading)}>Music</legend>
        {children}
      </fieldset>
    </form>
  );
};

export const Recordings = ({
  assets,
}: Readonly<{ assets: readonly AudioTrack[] }>) => {
  const { library } = useRequiredContext(EditorContext);
  return <RecordEditor library={library} assets={assets} />;
};
