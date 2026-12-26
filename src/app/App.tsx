import { useEffect, useState } from 'react';
import { AccountPanel, ContentStatus } from '@/app/AccountPanel';
import { bootstrap } from '@/app/bootstrap';
import { NewPassword } from '@/app/NewPassword';
import { OfflineSection } from '@/app/OfflineSection';
import { ProblemPanel, StatusChips } from '@/app/ProblemPanel';
import { SaveFileSection } from '@/app/SaveFileSection';
import { useSceneDirector } from '@/app/useSceneDirector';
import { WordReward } from '@/app/WordReward';
import { LanternGame } from '@/lantern/LanternGame';
import { MessagesGame } from '@/messages/MessagesGame';
import { WorkshopGame } from '@/workshop/WorkshopGame';
import { useModeStore } from '@/modes/modeStore';
import { VisitScreen } from '@/visit/VisitScreen';
import { GameCanvas } from '@/scenes/GameCanvas';
import { useSoundWorld } from '@/sound/useSoundWorld';
import { useGameStore } from '@/store/gameStore';
import { Arrival } from '@/story/Arrival';
import { useArrival } from '@/story/arrivalStore';
import { COPY } from '@/ui/copy';
import { DoorScreen } from '@/ui/screens/DoorScreen';
import { QuestScreen } from '@/ui/screens/QuestScreen';
import { SettingsPanel, useApplySettings } from '@/ui/screens/SettingsPanel';
import { useInputMode } from '@/ui/inputMode';
import { useTapSound } from '@/ui/useTapSound';
import { Icon } from '@/ui/icons';
import '@/ui/screens.css';

/**
 * `?renderer=canvas` forces the simple renderer. End-to-end tests use it:
 * WebGL with no GPU draws about 7 frames a second and slows every action.
 */
const RENDERER =
  new URLSearchParams(window.location.search).get('renderer') === 'canvas' ? 'canvas' : 'auto';

export function App() {
  const phase = useGameStore((s) => s.phase);
  const questId = useGameStore((s) => s.questId);
  const error = useGameStore((s) => s.error);
  const leaveQuest = useGameStore((s) => s.leaveQuest);
  const mode = useModeStore((s) => s.mode);
  const arriving = useArrival((s) => s.playing);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    void bootstrap();
  }, []);
  useApplySettings();
  useSceneDirector();
  useTapSound();
  useInputMode();
  useSoundWorld();

  return (
    <div className="app" data-phase={phase}>
      <GameCanvas renderer={RENDERER} />
      {phase === 'loading' && (
        <div className="screen screen--centre">
          <p className="loading" role="status">
            <span className="loading__compass" aria-hidden="true" />
            {COPY.loading}
          </p>
        </div>
      )}
      {phase === 'error' && (
        <div className="screen screen--centre">
          <ProblemPanel message={COPY.loadError} details={error} />
        </div>
      )}
      {phase === 'door' && mode === null && <DoorScreen />}
      {phase === 'door' && mode === 'lantern' && <LanternGame />}
      {phase === 'door' && mode === 'messages' && <MessagesGame />}
      {phase === 'door' && mode === 'workshop' && <WorkshopGame />}
      {phase === 'door' && mode === 'visit' && <VisitScreen />}
      {phase === 'quest' && (arriving ? <Arrival /> : <QuestScreen key={questId} />)}
      <WordReward />
      <StatusChips />

      {phase !== 'loading' && !settingsOpen && mode === null && (
        <button
          type="button"
          className="gear"
          aria-label={COPY.settings.open}
          onClick={() => setSettingsOpen(true)}
        >
          <Icon name="gear" />
        </button>
      )}
      {settingsOpen && (
        <SettingsPanel
          onClose={() => setSettingsOpen(false)}
          onFrontDoor={
            phase === 'quest'
              ? () => {
                  leaveQuest();
                  setSettingsOpen(false);
                }
              : null
          }
          account={<AccountPanel />}
          saveFile={
            <>
              <SaveFileSection />
              <OfflineSection />
            </>
          }
          about={<ContentStatus />}
        />
      )}
      <NewPassword />
    </div>
  );
}
