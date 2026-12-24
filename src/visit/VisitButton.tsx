import { useModeStore } from '@/modes/modeStore';
import { questTitle } from '@/ui/contentLookup';
import { VISIT_COPY as C } from '@/visit/visitCopy';
import { visitScenes } from '@/visit/visitData';

/** Goes back to the place of a finished quest. A quest with no place of its own has no button. */
export function VisitButton({ questId, onVisit }: { questId: string; onVisit: () => void }) {
  const enter = useModeStore((s) => s.enter);
  const goTo = useModeStore((s) => s.goTo);
  const [scene] = visitScenes(questId);
  if (!scene) return null;
  return (
    <button
      type="button"
      className="button button--small button--quiet"
      data-testid="visit"
      aria-label={C.visitLabel(questTitle(questId)?.es ?? '')}
      onClick={() => {
        onVisit();
        enter('visit', questId);
        goTo(scene);
      }}
    >
      {C.visit}
    </button>
  );
}
