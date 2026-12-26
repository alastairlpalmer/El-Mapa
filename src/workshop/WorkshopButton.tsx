import { useModeStore } from '@/modes/modeStore';
import { useGameStore } from '@/store/gameStore';
import { ModeButtonText } from '@/ui/components/ModeButtonText';
import { Icon } from '@/ui/icons';
import { WORKSHOP_COPY as C } from '@/workshop/workshopCopy';
import { isWorkshopOpen, workshopFile } from '@/workshop/workshopData';
import '@/modes/modes.css';

/** The way into the word workshop, on the home screen. */
export function WorkshopButton() {
  const questProgress = useGameStore((s) => s.questProgress);
  const enter = useModeStore((s) => s.enter);
  const file = workshopFile();
  if (!file || !isWorkshopOpen(file, questProgress)) return null;
  return (
    <button
      type="button"
      className="button button--quiet door__go"
      data-testid="open-workshop"
      onClick={() => enter('workshop')}
    >
      <Icon name="swap" />
      <ModeButtonText help={C.buttonHelp}>{C.button}</ModeButtonText>
    </button>
  );
}
