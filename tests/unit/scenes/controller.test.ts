import { describe, expect, it, vi } from 'vitest';
import { createSceneController } from '@/scenes/controller';
import type { ObjectRects, SceneEngine } from '@/scenes/controller';

interface FakeEngine extends SceneEngine {
  calls: string[];
  rects: ObjectRects;
  sceneId: string | null;
}

function fakeEngine(): FakeEngine {
  const engine: FakeEngine = {
    calls: [],
    rects: {},
    sceneId: null,
    setScene: (sceneId) => {
      engine.calls.push(`setScene:${sceneId}`);
      if (sceneId === 'missing') return Promise.reject(new Error('Unknown scene id'));
      engine.sceneId = sceneId;
      return Promise.resolve();
    },
    setObjectState: (id, state, options) => {
      engine.calls.push(`state:${id}:${state}:${options?.fade ?? '-'}`);
    },
    setObjectStates: (states) => {
      engine.calls.push(`states:${JSON.stringify(states)}`);
    },
    restoreObject: (id, toState) => {
      engine.calls.push(`restore:${id}:${toState ?? 'default'}`);
      return Promise.resolve();
    },
    setVillageColour: (level) => {
      engine.calls.push(`colour:${level}`);
    },
    setFocusMode: (on) => {
      engine.calls.push(`focus:${on}`);
    },
    setReducedMotion: (on) => {
      engine.calls.push(`reduced:${on}`);
    },
    setSafeRect: (rect) => {
      engine.calls.push(`safe:${rect ? rect.height : 'null'}`);
    },
    setPan: (position) => {
      engine.calls.push(`pan:${position ?? 'null'}`);
    },
    setWorldMode: (mode) => {
      engine.calls.push(`world:${mode}`);
    },
    highlightObject: (id) => {
      engine.calls.push(`highlight:${id}`);
    },
    setSpeaking: (id) => {
      engine.calls.push(`speaking:${id}`);
    },
    setPlayer: (sprite) => {
      engine.calls.push(`player:${sprite?.key ?? 'null'}`);
    },
    setExtras: (ids) => {
      engine.calls.push(`extras:${ids.join()}`);
    },
    react: (id, mood) => {
      engine.calls.push(`react:${id}:${mood}`);
    },
    getObjectRects: () => engine.rects,
    getSceneId: () => engine.sceneId,
  };
  return engine;
}

describe('scene controller', () => {
  it('drops a mouth or a reaction that comes before the engine, and sends it after', () => {
    const controller = createSceneController();
    controller.setSpeaking('javi');
    controller.react('javi', 'happy');
    const engine = fakeEngine();
    controller.attach(engine);
    expect(engine.calls).toEqual([]);
    controller.setSpeaking('javi');
    controller.react('javi', 'happy');
    expect(engine.calls).toEqual(['speaking:javi', 'react:javi:happy']);
  });

  it('keeps the player until the engine is ready', () => {
    const controller = createSceneController();
    const face = 'face.webp';
    const faces = {
      rest: face,
      blink: face,
      talkA: face,
      talkO: face,
      happy: face,
      puzzled: face,
    };
    controller.setPlayer({ key: 'look-1', behind: [], faces, front: [] });
    const engine = fakeEngine();
    controller.attach(engine);
    controller.setPlayer(null);
    expect(engine.calls).toEqual(['player:look-1', 'player:null']);
  });

  it('keeps commands that come before the engine is ready, and sends them in order', () => {
    const controller = createSceneController();
    expect(controller.ready).toBe(false);

    void controller.setScene('casa.hall');
    controller.setReducedMotion(true);
    controller.setVillageColour(0.4);
    controller.setObjectStates({ 'hall.mesa': 'new' });
    controller.setObjectState('hall.silla', 'fading', { fade: 0.5 });
    controller.setSafeRect({ x: 0, y: 0, width: 390, height: 420 });
    controller.setFocusMode(true);
    controller.highlightObject('hall.mesa');
    void controller.restoreObject('hall.mesa');

    const engine = fakeEngine();
    expect(engine.calls).toEqual([]);
    controller.attach(engine);

    expect(controller.ready).toBe(true);
    expect(engine.calls).toEqual([
      'setScene:casa.hall',
      'reduced:true',
      'colour:0.4',
      'states:{"hall.mesa":"new"}',
      'state:hall.silla:fading:0.5',
      'safe:420',
      'focus:true',
      'highlight:hall.mesa',
      'restore:hall.mesa:default',
    ]);
  });

  it('sends commands at once when the engine is ready', () => {
    const controller = createSceneController();
    const engine = fakeEngine();
    controller.attach(engine);
    controller.setFocusMode(true);
    void controller.restoreObject('hall.puerta', 'known');
    expect(engine.calls).toEqual(['focus:true', 'restore:hall.puerta:known']);
  });

  it('resolves a queued promise only after the engine did the work', async () => {
    const controller = createSceneController();
    const done = vi.fn();
    const promise = controller.setScene('casa.hall').then(done);
    await Promise.resolve();
    expect(done).not.toHaveBeenCalled();

    controller.attach(fakeEngine());
    await promise;
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('passes an engine error to the caller, also from the queue', async () => {
    const controller = createSceneController();
    const queued = controller.setScene('missing');
    controller.attach(fakeEngine());
    await expect(queued).rejects.toThrow('Unknown scene id');
    await expect(controller.setScene('missing')).rejects.toThrow('Unknown scene id');
  });

  it('copies data in the queue, so later changes by the caller do not matter', () => {
    const controller = createSceneController();
    const states: Record<string, 'new' | 'known'> = { 'hall.mesa': 'new' };
    const rect = { x: 0, y: 0, width: 100, height: 200 };
    controller.setObjectStates(states);
    controller.setSafeRect(rect);
    states['hall.mesa'] = 'known';
    rect.height = 999;
    const engine = fakeEngine();
    controller.attach(engine);
    expect(engine.calls).toEqual(['states:{"hall.mesa":"new"}', 'safe:200']);
  });

  it('has no rects and no scene before the engine is ready', () => {
    const controller = createSceneController();
    expect(controller.getObjectRects()).toEqual({});
    expect(controller.getSceneId()).toBeNull();
  });

  it('tells listeners about the layout, and stops after unsubscribe', () => {
    const controller = createSceneController();
    const engine = fakeEngine();
    engine.sceneId = 'casa.hall';
    engine.rects = { 'hall.mesa': { x: 1, y: 2, width: 50, height: 60 } };
    const listener = vi.fn();
    const stop = controller.onLayout(listener);

    controller.attach(engine);
    expect(listener).toHaveBeenLastCalledWith({ sceneId: 'casa.hall', rects: engine.rects });
    expect(controller.getObjectRects()).toBe(engine.rects);

    controller.emitLayout();
    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    controller.emitLayout();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('queues again after the engine goes away', () => {
    const controller = createSceneController();
    const first = fakeEngine();
    controller.attach(first);
    const listener = vi.fn();
    controller.onLayout(listener);

    controller.detach();
    expect(controller.ready).toBe(false);
    expect(listener).toHaveBeenLastCalledWith({ sceneId: null, rects: {} });
    controller.setFocusMode(true);
    expect(first.calls).toEqual([]);

    const second = fakeEngine();
    controller.attach(second);
    expect(second.calls).toEqual(['focus:true']);
  });
});
