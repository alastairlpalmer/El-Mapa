import type { CharacterMood } from '@/scenes/types';
import { assetUrl } from '@/ui/asset';
import { useVoice } from '@/ui/audio';
import { portraitFaces } from '@/ui/portraits';
import { useMouth } from '@/ui/useMouth';

/** The face of the speaker beside the line. It talks with the voice and reacts to the answer. */
export function Portrait({ speaker, mood }: { speaker: string; mood?: CharacterMood | null }) {
  const playing = useVoice((s) => s.playing);
  const mouth = useMouth(playing);

  const faces = portraitFaces(speaker);
  if (!faces) return null;
  const face = mouth ?? mood ?? 'rest';
  const shown = face in faces ? face : 'rest';
  // All faces are in the page, so a change never waits for a file.
  return (
    <span className="portrait" data-face={shown} aria-hidden="true">
      {Object.entries(faces).map(([id, path]) => (
        <img key={id} src={assetUrl(path)} alt="" data-shown={id === shown ? 'true' : undefined} />
      ))}
    </span>
  );
}
