"use client";
import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import type { SiteConfig } from "#modules/config";

import { useWideDesk } from "../../_hooks/wide-desk.hook";
import { RetroComputer } from "../display/retro-computer.component";
import { RecordPlayer } from "../record-player/record-player.component";
import { BookStack } from "./book-stack.component";
import { Coffee } from "./coffee.component";
import { CompactHome } from "./compact-home.component";
import { DeskItemFrame } from "./desk-item.component";
import { DeskLamp } from "./desk-lamp.component";
import { Intro } from "./intro.component";
import { lampOff } from "./lamp.stylex";
import { Letter } from "./letter.component";
import { Pencil } from "./pencil.component";
import { desk } from "./reading-desk.style";

export function ReadingDesk({ site }: Readonly<{ site: SiteConfig }>) {
  const [lampOn, setLampOn] = useAtom(lampOnAtom);
  const wide = useWideDesk();

  return (
    <div {...stylex.props(desk.scene, !lampOn && lampOff)}>
      <div data-desk-glow="" {...stylex.props(desk.glow)} aria-hidden="true" />
      <div {...stylex.props(desk.grid)} data-desk-scene>
        {wide !== true && <CompactHome site={site} />}
        {wide !== false && (
          <>
            <DeskItemFrame type="intro">
              <Intro site={site} />
            </DeskItemFrame>
            <DeskItemFrame type="books">
              <BookStack />
            </DeskItemFrame>
            <DeskItemFrame type="letter">
              <Letter />
            </DeskItemFrame>
          </>
        )}
        <DeskItemFrame type="display">
          <RetroComputer onDesk />
        </DeskItemFrame>
        {wide !== false && (
          <DeskItemFrame type="record">
            <RecordPlayer />
          </DeskItemFrame>
        )}
        <DeskItemFrame type="lamp">
          <DeskLamp on={lampOn} toggle={() => setLampOn((on) => !on)} />
        </DeskItemFrame>
        {wide !== false && (
          <>
            <DeskItemFrame type="coffee">
              <Coffee />
            </DeskItemFrame>
            <DeskItemFrame type="pencil">
              <Pencil />
            </DeskItemFrame>
          </>
        )}
      </div>
    </div>
  );
}
