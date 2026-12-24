import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SceneHotspots } from '@/scenes/SceneHotspots';
import { createSceneController } from '@/scenes/controller';
import type { ObjectRects, SceneEngine } from '@/scenes/controller';

function engineWith(rects: { current: ObjectRects }): SceneEngine {
  return {
    setScene: () => Promise.resolve(),
    setObjectState: () => undefined,
    setObjectStates: () => undefined,
    restoreObject: () => Promise.resolve(),
    setVillageColour: () => undefined,
    setFocusMode: () => undefined,
    setReducedMotion: () => undefined,
    setSafeRect: () => undefined,
    setPan: () => undefined,
    setWorldMode: () => undefined,
    highlightObject: () => undefined,
    setSpeaking: () => undefined,
    setPlayer: () => undefined,
    setExtras: () => undefined,
    react: () => undefined,
    getObjectRects: () => rects.current,
    getSceneId: () => 'casa.hall',
  };
}

afterEach(cleanup);

describe('SceneHotspots', () => {
  it('puts one named button on each object that is in the scene', () => {
    const controller = createSceneController();
    const rects = {
      current: {
        'hall.mesa': { x: 100, y: 200, width: 120, height: 80 },
        'hall.llave': { x: 300, y: 50, width: 44, height: 52 },
      } as ObjectRects,
    };
    controller.attach(engineWith(rects));
    const onSelect = vi.fn();

    render(
      <SceneHotspots
        controller={controller}
        onSelect={onSelect}
        hotspots={[
          { id: 'hall.mesa', label: 'Object 1 of 2, not named yet', active: true },
          { id: 'hall.llave', label: 'Object 2 of 2, not named yet' },
          { id: 'hall.not-in-scene', label: 'Not shown' },
        ]}
      />,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    const table = screen.getByRole('button', { name: 'Object 1 of 2, not named yet' });
    expect(table).toHaveStyle({ left: '100px', top: '200px', width: '120px', height: '80px' });
    expect(table).toHaveAttribute('data-active', 'true');
    expect(table).toHaveAttribute('type', 'button');

    fireEvent.click(screen.getByRole('button', { name: 'Object 2 of 2, not named yet' }));
    expect(onSelect).toHaveBeenCalledWith('hall.llave');
  });

  it('follows the layout of the scene', () => {
    const controller = createSceneController();
    const rects = { current: {} as ObjectRects };
    render(
      <SceneHotspots
        controller={controller}
        onSelect={() => undefined}
        hotspots={[{ id: 'hall.mesa', label: 'Table hotspot' }]}
      />,
    );
    // The engine is not ready: no buttons.
    expect(screen.queryByRole('button')).toBeNull();

    act(() => controller.attach(engineWith(rects)));
    expect(screen.queryByRole('button')).toBeNull();

    rects.current = { 'hall.mesa': { x: 10, y: 20, width: 60, height: 70 } };
    act(() => controller.emitLayout());
    expect(screen.getByRole('button', { name: 'Table hotspot' })).toHaveStyle({ left: '10px' });

    rects.current = { 'hall.mesa': { x: 40, y: 20, width: 60, height: 70 } };
    act(() => controller.emitLayout());
    expect(screen.getByRole('button', { name: 'Table hotspot' })).toHaveStyle({ left: '40px' });
  });

  it('does not select a disabled hotspot', () => {
    const controller = createSceneController();
    controller.attach(
      engineWith({ current: { 'hall.mesa': { x: 0, y: 0, width: 50, height: 50 } } }),
    );
    const onSelect = vi.fn();
    render(
      <SceneHotspots
        controller={controller}
        onSelect={onSelect}
        hotspots={[{ id: 'hall.mesa', label: 'Table hotspot', disabled: true }]}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Table hotspot' }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
