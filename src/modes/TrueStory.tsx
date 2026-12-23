import type { Localized } from '@/content/schema';
import { playSpanish } from '@/ui/audio';
import { Icon } from '@/ui/icons';

export interface Story {
  rosa: Localized;
  fact: string;
  sources: readonly string[];
}

/** Rosa's note in Spanish, the true story in English, and where it comes from. */
export function TrueStory({ story }: { story: Story }) {
  return (
    <div className="true-story">
      <p className="true-story__rosa">
        <button
          type="button"
          className="icon-button"
          aria-label={story.rosa.es}
          onClick={() => void playSpanish({ speak: story.rosa.es, speaker: 'rosa' })}
        >
          <Icon name="play" />
        </button>
        <span>
          <span lang="es">{story.rosa.es}</span>
          <small>{story.rosa.en}</small>
        </span>
      </p>
      <p>{story.fact}</p>
      <p className="book__small">
        Source:{' '}
        {story.sources.map((url) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {new URL(url).hostname}
          </a>
        ))}
      </p>
    </div>
  );
}
