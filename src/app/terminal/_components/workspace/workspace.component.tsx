"use client";
import * as stylex from "@stylexjs/stylex";
import { Maximize2, Minimize2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast, Toaster } from "sonner";

import { usePlayback } from "#hooks/audio/playback.hook";
import { like } from "#lib/server/actions/visitor.actions";
import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths, pathHash } from "#lib/shared/terminal/location.helper";
import { DirectoryTree } from "#terminal/components/directory.component";
import { Editor } from "#terminal/components/editor/editor.component";
import { Publish } from "#terminal/components/editor/publish.component";
import { Reader } from "#terminal/components/reader/reader.component";
import { Clock } from "#terminal/components/shell/clock.component";
import { CommandLine } from "#terminal/components/shell/command-line.component";
import {
  publicEnvironment,
  environmentText,
} from "#terminal/components/shell/environment.helper";
import { Login } from "#terminal/components/shell/login.component";
import { Prompt } from "#terminal/components/shell/prompt.component";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";
import { sendToDesk } from "#terminal/lib/desk.browser";
import {
  filesFor,
  isReadable,
  textFile,
  noteFile,
  type Directory,
  type FileNode,
} from "#terminal/lib/files.helper";

import { Boot } from "./boot.component";
import { useGuestbook } from "./guestbook.hook";
import { useLinkedNote } from "./linked-note.hook";
import { usePreferences } from "./preferences.hook";
import { useTerminalKeys } from "./terminal-keys.hook";
import { useTerminalSession } from "./terminal-session.hook";

const enter = stylex.keyframes({
  from: { opacity: 0, transform: "translateY(5px)" },
  to: { opacity: 1, transform: "translateY(0)" },
});

const styles = stylex.create({
  enter: {
    animationName: { default: enter, [media.reduce]: "none" },
    animationDuration: "300ms",
    animationTimingFunction: "ease-out",
  },
  workspace: {
    width: "100%",
    height: "100%",
    position: "relative",
    outlineStyle: "none",
    display: "grid",
    gridTemplateRows: "auto minmax(0,1fr)",
    gridTemplateColumns: "minmax(0,1fr)",
    // Keep text and insets continuous as the desk computer changes size.
    fontSize: "clamp(13px, min(10px + 0.8cqw, 9px + 1.25cqh), 19px)",
    "--line": "1.48em",
    "--block-inset": "clamp(6px,4cqh - 6px,30px)",
    paddingBlock: "var(--block-inset)",
    "--inset": "clamp(12px,2.3cqw,36px)",
    paddingInline: "var(--inset)",
  },
  boot: { padding: "1.5em" },
  toast: {
    insetInline: 0,
    width: "fit-content",
    maxWidth: "92%",
    marginInline: "auto",
    paddingBlock: "3px",
    paddingInline: "1ch",
    overflowWrap: "anywhere",
    textAlign: "center",
  },
  header: { gap: { default: "1ch", [media.narrow]: "0.5ch" } },
  title: { flexGrow: "1", flexShrink: "1", flexBasis: "0%", whiteSpace: "pre" },
  shortTitle: {
    "::before": {
      content: { default: "none", [media.tiny]: '"$ "' },
      color: ansi.green,
    },
  },
  footer: {
    paddingTop: "0.35em",
    marginTop: "auto",
    flex: "none",
    gap: { default: "2ch", [media.narrow]: "1ch" },
    fontSize: { default: "inherit", [media.narrow]: 12 },
  },
  help: { marginInlineStart: "auto" },
  tree: { paddingInline: "0.5ch", fontWeight: 700 },

  track: { maxWidth: "26%" },
  hideTiny: { display: { default: null, [media.tiny]: "none" } },
});

const copy = defaultDictionary.desk;

const RetryTerminal = ({ embedded }: Readonly<{ embedded: boolean }>) => {
  useEffect(() => {
    if (embedded) sendToDesk({ type: "terminal:failed" });
  }, [embedded]);
  return (
    <div {...stylex.props(styles.boot)}>
      <button
        type="button"
        {...stylex.props(common.control)}
        onClick={() => location.reload()}
      >
        Could not read files. Retry
      </button>
    </div>
  );
};

const Workspace = ({
  data,
  embedded,
  initialHash,
}: Readonly<{ data: Directory; initialHash: string; embedded: boolean }>) => {
  const session = useTerminalSession(embedded, initialHash);
  const {
    program,
    file: selected,
    expanded,
    enlarged,
    onToggle,
    navigate,
    player,
    ready,
  } = session;
  const prefs = usePreferences(embedded);
  const [showAll, setShowAll] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const guestbook = useGuestbook(data.guestbook);
  const [passkey, setPasskey] = useState(false);
  const { admin } = data;
  const local = usePlayback();
  const playback =
    player === undefined
      ? local && {
          title: local.track.title,
          active: local.active,
          error: local.state === "error",
        }
      : player;
  const music = (playing: boolean) => {
    if (!playback) return "No playable tracks";
    if (embedded) sendToDesk({ type: "terminal:music", playing });
    else if (local && local.active !== playing) local.toggle();
    return `${playing ? "Play" : "Pause"} ${playback.title}`;
  };
  const boot = !program;
  useEffect(() => {
    if (ready && boot && !prefs.bootAnimation) session.showTree();
  }, [ready, boot, prefs.bootAnimation, session]);
  useEffect(() => {
    setPublishing(false);
  }, [program, selected]);
  const [likes, setLikes] = useState(data.stats.likes);
  useEffect(() => {
    setLikes((previous) => Math.max(previous, data.stats.likes));
  }, [data.stats.likes]);
  const root = useRef<HTMLDivElement>(null);
  const author = data.author || copy.author;
  const env = publicEnvironment(author, admin);
  const files = [
    ...filesFor(data, guestbook.book, likes, guestbook.file),
    textFile(paths.env, environmentText(env)),
    prefs.file,
  ];
  const hidden = prefs.showHidden || showAll;
  const visible = hidden
    ? files
    : files.filter((item) => !item.key.startsWith("."));
  const found = selected
    ? files
        .flatMap((node) => (node.kind === "directory" ? node.children : [node]))
        .find((node) => node.key === selected)
    : undefined;
  const linked = useLinkedNote(
    !found && selected.startsWith("guestbook/") ? selected : undefined,
  );
  const current =
    found && isReadable(found)
      ? found
      : (linked ??
        (selected
          ? textFile(selected, "File no longer available.", "document.md")
          : undefined));
  const editing = program === "vim";
  const login = program === "auth";
  const shell = program === "shell";
  const showTree = program === "tree";
  const home = showTree || shell;
  const updateLikes = (count: number) =>
    setLikes((old) => Math.max(old, count));
  const addLike = async () => {
    try {
      const count = await like();
      updateLikes(count);
      toast("♥ Thanks for the love!");
      return count;
    } catch {
      toast(copy.likeFailed);
      return null;
    }
  };
  const reply = useRef<((message: string) => void) | undefined>(undefined);
  const signIn = (usePasskey = false, output?: (message: string) => void) => {
    reply.current = output;
    setPasskey(usePasskey);
    navigate({ program: "auth" });
  };
  const show = (program: "less" | "vim", file: string) =>
    navigate({ program, file });
  const open = (item: FileNode) => {
    if (item.kind === "directory") {
      navigate({
        program: "tree",
        expanded: expanded.includes(item.key)
          ? expanded.filter((key) => key !== item.key)
          : [...expanded, item.key],
      });
    } else if (item.kind === "auth") signIn();
    else if (isReadable(item))
      show(item.kind === "text" && item.write ? "vim" : "less", item.key);
  };
  const selectedRowRef = useTerminalKeys(root, {
    active: showTree,
    expanded,
    help: () => show("less", paths.help),
    shell: session.shell,
    back: enlarged ? onToggle : undefined,
  });
  const finish = (note?: GuestbookEntry) => {
    setPublishing(false);
    if (note) {
      guestbook.add(note);
      selectedRowRef.current = noteFile(note).key;
      toast("Note published");
      if (editing) session.close();
    }
  };
  if (!ready) return null;
  if (boot)
    return (
      <div {...stylex.props(styles.workspace)}>
        {prefs.bootAnimation && (
          <Boot admin={admin} finish={session.showTree} />
        )}
      </div>
    );
  return (
    <div
      {...stylex.props(styles.workspace, !embedded && styles.enter)}
      tabIndex={-1}
      ref={root}
    >
      <header {...stylex.props(common.row, styles.header)}>
        <h1
          {...stylex.props(
            common.ellipsis,
            styles.title,
            !home && styles.shortTitle,
          )}
        >
          <Prompt admin={admin} reading={!home} />
          {
            {
              auth: "login",
              vim: selected ? `vim ${selected}` : "vim",
              less: `less ${current?.name ?? selected}`,
              shell: "bash",
              tree: hidden ? "tree -aF /" : "tree -F /",
            }[program]
          }
        </h1>
        {home && playback?.error && (
          <span {...stylex.props(common.dim, common.optional)}>
            Audio unavailable
          </span>
        )}
        {home && playback?.active && (
          <button
            type="button"
            onClick={() => music(false)}
            {...stylex.props(
              common.control,
              common.dim,
              common.ellipsis,
              styles.track,
              common.optional,
            )}
          >
            Ⅱ {playback.title}
          </button>
        )}
        <Clock reading={!home} />
        {onToggle && (
          <button
            type="button"
            aria-label={enlarged ? "Restore terminal" : "Enlarge terminal"}
            title={enlarged ? "Restore terminal" : "Enlarge terminal"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onToggle}
            {...stylex.props(common.control, common.headerAction)}
          >
            {enlarged ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        )}
      </header>
      <div {...stylex.props(common.column)} hidden={!showTree}>
        <DirectoryTree
          items={visible}
          admin={admin}
          embedded={embedded}
          login={() => signIn()}
          shell={session.shell}
          expanded={expanded}
          like={addLike}
          more={guestbook.more}
          loading={guestbook.loading}
          open={open}
        />
        <footer {...stylex.props(common.row, styles.footer)}>
          <span {...stylex.props(common.inverse, styles.tree)}>TREE</span>
          <span {...stylex.props(common.dim, styles.hideTiny)}>↑↓ Move</span>
          <span {...stylex.props(common.dim, common.optional)}>→ Open</span>
          <button
            type="button"
            {...stylex.props(common.control, common.green)}
            onClick={session.shell}
          >
            : Shell
          </button>
          <button
            type="button"
            {...stylex.props(common.control, common.dim, styles.help)}
            onClick={() => show("less", paths.help)}
          >
            ? Help
          </button>
        </footer>
      </div>
      <CommandLine
        active={shell}
        blink={prefs.blink}
        context={{
          admin,
          files,
          env,
          showHidden: prefs.showHidden,
          cwd: session.cwd,
        }}
        actions={{
          lamp: prefs.switchLamp,
          cd: (cwd) => navigate({ cwd }),
          music,
          open: show,
          login: signIn,
          publish: () => setPublishing(true),
          setLikes: updateLikes,
          back: (hidden) => {
            if (hidden !== undefined) setShowAll(hidden);
            session.showTree();
          },
          reboot: () => {
            navigate({ program: "" });
            setShowAll(false);
            selectedRowRef.current = paths.readme;
          },
        }}
      />
      {login && (
        <Login
          admin={admin}
          passkey={passkey}
          close={(message) => {
            setPasskey(false);
            if (message) (reply.current ?? toast)(message);
            reply.current = undefined;
            session.close();
          }}
        />
      )}
      {current && program === "less" && (
        <Reader
          file={current}
          key={current.key}
          close={session.close}
          author={author}
        />
      )}
      {editing && (
        <Editor
          key={selected}
          file={current}
          exit={session.close}
          action={
            selected === paths.newNote
              ? { label: "Publish", run: () => setPublishing(true) }
              : undefined
          }
        />
      )}
      {publishing && <Publish close={finish} />}
      <Toaster
        position="bottom-center"
        theme="dark"
        duration={2200}
        visibleToasts={1}
        hotkey={[]}
        offset="12%"
        mobileOffset={{ left: 0, right: 0, bottom: "12%" }}
        style={{ fontFamily: "inherit" }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: stylex.props(common.inverse, styles.toast).className,
          },
        }}
      />
    </div>
  );
};

export const TerminalScreen = ({
  data,
  documentRequest,
}: Readonly<{ data: Directory | null; documentRequest: boolean }>) => {
  const params = useSearchParams();
  const path = usePathname().slice(ROUTES.TERMINAL.length + 1);
  const [embedded] = useState(
    () => !documentRequest && params.get("embed") === "1",
  );
  const initialHash = pathHash(path, params);
  if (path && !initialHash) return null;
  if (!data) return <RetryTerminal embedded={embedded} />;
  return (
    <Workspace initialHash={initialHash} embedded={embedded} data={data} />
  );
};
