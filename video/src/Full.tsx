import { Audio, Sequence, staticFile } from "remotion";
import { ShotStart } from "./film/Camera";
import { FILM } from "./shots/all";

export const Full: React.FC = () => (
  <>
    <Audio src={staticFile("audio/voice.wav")} volume={1.0} />
    <Audio src={staticFile("audio/music.wav")} volume={0.14} />
    <Audio src={staticFile("audio/sfx.wav")} volume={0.28} />
    {FILM.map(({ id, Shot, from, durationInFrames }) => (
      <Sequence
        key={id}
        from={from}
        durationInFrames={durationInFrames}
        name={id}
      >
        <ShotStart.Provider value={from}>
          <Shot />
        </ShotStart.Provider>
      </Sequence>
    ))}
  </>
);
