import { Composition } from "remotion";
import { Full } from "./Full";
import { FILM } from "./shots/all";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./timing";

const frame = { width: WIDTH, height: HEIGHT, fps: FPS };

/** One composition per shot plus the full assembled film. */
export const Root: React.FC = () => (
  <>
    <Composition
      id="Full"
      component={Full}
      {...frame}
      durationInFrames={TOTAL_FRAMES}
    />
    {FILM.map(({ id, Shot, durationInFrames }) => (
      <Composition
        key={id}
        id={id}
        component={Shot}
        {...frame}
        durationInFrames={durationInFrames}
      />
    ))}
  </>
);
