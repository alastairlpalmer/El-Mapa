import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MasteryState } from '@/engine/contracts';
import { GameCanvas } from '@/scenes/GameCanvas';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { createSceneController } from '@/scenes/controller';
import { DEFAULT_SCENE_ID, getSceneDef, listSceneIds } from '@/scenes/defs';
import type { ObjectVisualState, SceneId, SceneObjectId } from '@/scenes/types';
import '@/scenes/preview.css';

/**
 * Scene preview: a development tool to check scenes without the game.
 * Open `/src/scenes/preview.html` in `npm run dev`.
 * URL values (all optional): scene, state, level, focus, reduced, dock, highlight, hotspots,
 * panel=0 (hide the controls), renderer=canvas.
 * The interface text here is for developers. It is not game text.
 */

const STATES: readonly ObjectVisualState[] = [
  'unmet',
  'new',
  'learning',
  'known',
  'mastered',
  'fading',
];
const RESTORE_TARGETS: readonly MasteryState[] = ['learning', 'known', 'mastered'];
const DOCK_SHARE = 0.45;

function readParams(): URLSearchParams {
  return new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
}

function isState(value: string | null): value is ObjectVisualState {
  return STATES.some((state) => state === value);
}

export function ScenePreview() {
  const [params] = useState(readParams);
  const [controller] = useState(createSceneController);
  const stageRef = useRef<HTMLDivElement>(null);

  const paramScene = params.get('scene') ?? params.get('scene-preview');
  const firstScene = paramScene && getSceneDef(paramScene) ? paramScene : DEFAULT_SCENE_ID;
  const paramState = params.get('state');
  const [sceneId, setSceneId] = useState<SceneId>(firstScene);
  const [allState, setAllState] = useState<ObjectVisualState>(
    isState(paramState) ? paramState : 'unmet',
  );
  const [level, setLevel] = useState(() => Number(params.get('level') ?? 0) || 0);
  const [focus, setFocus] = useState(params.get('focus') === '1');
  const [reduced, setReduced] = useState(params.get('reduced') === '1');
  const [dock, setDock] = useState(params.get('dock') === '1');
  const [showHotspots, setShowHotspots] = useState(params.get('hotspots') === '1');
  const [highlight, setHighlight] = useState<SceneObjectId | ''>(params.get('highlight') ?? '');
  const [target, setTarget] = useState<SceneObjectId | ''>('');
  const [restoreTo, setRestoreTo] = useState<MasteryState>('learning');
  const [status, setStatus] = useState('Loading the engine…');
  const [lastSelected, setLastSelected] = useState('');
  const showPanel = params.get('panel') !== '0';

  const objects = useMemo(() => getSceneDef(sceneId)?.objects ?? [], [sceneId]);
  const nameable = useMemo(() => objects.filter((object) => object.kind === 'nameable'), [objects]);
  const targetId =
    target !== '' && nameable.some((o) => o.id === target) ? target : nameable[0]?.id;

  // For scripts (screenshots, manual tests in the console).
  useEffect(() => {
    (window as unknown as { __scene?: unknown }).__scene = controller;
  }, [controller]);

  useEffect(() => {
    void controller.setScene(sceneId);
  }, [controller, sceneId]);

  useEffect(() => {
    const states: Record<SceneObjectId, ObjectVisualState> = {};
    for (const id of listSceneIds()) {
      for (const object of getSceneDef(id)?.objects ?? []) {
        if (object.kind === 'nameable') states[object.id] = allState;
      }
    }
    controller.setObjectStates(states);
  }, [controller, allState]);

  useEffect(() => controller.setVillageColour(level), [controller, level]);
  useEffect(() => controller.setFocusMode(focus), [controller, focus]);
  useEffect(() => controller.setReducedMotion(reduced), [controller, reduced]);
  useEffect(
    () => controller.highlightObject(highlight === '' ? null : highlight),
    [controller, highlight],
  );

  // The dock covers the lower part of the canvas. The scene keeps its subject above it.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = (): void => {
      controller.setSafeRect(
        dock
          ? {
              x: 0,
              y: 0,
              width: stage.clientWidth,
              height: stage.clientHeight * (1 - DOCK_SHARE),
            }
          : null,
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [controller, dock]);

  return (
    <div className="scene-preview" ref={stageRef} data-show-hotspots={showHotspots}>
      <GameCanvas
        controller={controller}
        initialScene={firstScene}
        renderer={params.get('renderer') === 'canvas' ? 'canvas' : 'auto'}
        onReady={() => setStatus('Engine ready.')}
      />
      <SceneHotspots
        controller={controller}
        hotspots={objects.map((object) => ({
          id: object.id,
          label: object.id,
          active: object.id === highlight,
        }))}
        onSelect={(id) => {
          setLastSelected(id);
          setHighlight(id);
        }}
      />
      {dock ? (
        <div className="scene-preview__dock" style={{ height: `${DOCK_SHARE * 100}%` }}>
          Dock area (the scene keeps its objects above this)
        </div>
      ) : null}
      {showPanel ? (
        <section className="scene-preview__panel" aria-label="Scene preview controls">
          <h1>Scene preview</h1>
          <div className="scene-preview__row">
            <span>Scene</span>
            {listSceneIds().map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === sceneId}
                onClick={() => setSceneId(id)}
              >
                {id}
              </button>
            ))}
          </div>
          <div className="scene-preview__row">
            <span>State of all nameable objects</span>
            {STATES.map((state) => (
              <button
                key={state}
                type="button"
                aria-pressed={state === allState}
                onClick={() => setAllState(state)}
              >
                {state}
              </button>
            ))}
          </div>
          <div className="scene-preview__row">
            <span>Restore one object</span>
            <select
              aria-label="Object"
              value={targetId ?? ''}
              onChange={(event) => setTarget(event.target.value)}
            >
              {nameable.map((object) => (
                <option key={object.id} value={object.id}>
                  {object.id}
                </option>
              ))}
            </select>
            <select
              aria-label="State after the restoration"
              value={restoreTo}
              onChange={(event) => {
                const next = RESTORE_TARGETS.find((state) => state === event.target.value);
                if (next) setRestoreTo(next);
              }}
            >
              {RESTORE_TARGETS.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!targetId}
              onClick={() => {
                if (!targetId) return;
                setStatus(`Restoring ${targetId}…`);
                void controller
                  .restoreObject(targetId, restoreTo)
                  .then(() => setStatus(`Restored ${targetId}.`));
              }}
            >
              Restore
            </button>
            <button
              type="button"
              disabled={!targetId}
              onClick={() => {
                if (targetId) controller.setObjectState(targetId, 'new');
              }}
            >
              Back to new
            </button>
          </div>
          <div className="scene-preview__row">
            <span>Village colour level: {Math.round(level * 100)}%</span>
            <input
              type="range"
              aria-label="Village colour level"
              min={0}
              max={1}
              step={0.05}
              value={level}
              onChange={(event) => setLevel(Number(event.target.value))}
            />
          </div>
          <div className="scene-preview__row">
            <span>Modes</span>
            <button type="button" aria-pressed={focus} onClick={() => setFocus((on) => !on)}>
              Focus mode
            </button>
            <button type="button" aria-pressed={reduced} onClick={() => setReduced((on) => !on)}>
              Reduced motion
            </button>
            <button type="button" aria-pressed={dock} onClick={() => setDock((on) => !on)}>
              Dock
            </button>
            <button
              type="button"
              aria-pressed={showHotspots}
              onClick={() => setShowHotspots((on) => !on)}
            >
              Show hotspots
            </button>
          </div>
          <div className="scene-preview__row">
            <span>Highlight (task object or speaker)</span>
            <select
              aria-label="Highlighted object"
              value={highlight}
              onChange={(event) => setHighlight(event.target.value)}
            >
              <option value="">none</option>
              {objects.map((object) => (
                <option key={object.id} value={object.id}>
                  {object.id}
                </option>
              ))}
            </select>
          </div>
          <p className="scene-preview__status" role="status">
            {status}
            {lastSelected ? ` Last hotspot: ${lastSelected}.` : ''}
          </p>
        </section>
      ) : null}
    </div>
  );
}
