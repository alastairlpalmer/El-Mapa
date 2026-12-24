/** A bar from the last story to the next one. The text beside it says the same in words. */
export function ModeProgress({ value, steps }: { value: number; steps: readonly number[] }) {
  const next = steps.find((step) => step > value);
  if (next === undefined) return null;
  const last = steps.filter((step) => step <= value).at(-1) ?? 0;
  const share = Math.round(((value - last) / (next - last)) * 100);
  return (
    <span className="mode-progress" aria-hidden="true">
      <i style={{ width: `${share}%` }} />
    </span>
  );
}
