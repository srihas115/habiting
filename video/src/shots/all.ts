import type { FC } from "react";
import { SHOTS, type ShotId } from "../timing";
import { S01 } from "./S01";
import { S02 } from "./S02";
import { S03 } from "./S03";
import { S04 } from "./S04";
import { S05 } from "./S05";
import { S06 } from "./S06";
import { S07 } from "./S07";
import { S08 } from "./S08";
import { S09 } from "./S09";
import { S10 } from "./S10";

const COMPONENTS: Record<ShotId, FC> = {
  S01,
  S02,
  S03,
  S04,
  S05,
  S06,
  S07,
  S08,
  S09,
  S10,
};

export const FILM = (Object.keys(COMPONENTS) as ShotId[]).map((id) => ({
  ...SHOTS[id],
  Shot: COMPONENTS[id],
}));
