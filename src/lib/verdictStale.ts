export type CheckedInputs = {
  startTime: string;
  endTime: string;
  untilMidnight: boolean;
  blocked: boolean;
};

/**
 * True when the current form inputs no longer match the ones the shown verdict
 * was computed from, meaning the verdict (and any explanation derived from it)
 * must not be presented as describing the current inputs.
 */
export function isVerdictStale(
  checked: CheckedInputs | null,
  current: CheckedInputs
): boolean {
  if (!checked) return true;
  return (
    checked.startTime !== current.startTime ||
    checked.endTime !== current.endTime ||
    checked.untilMidnight !== current.untilMidnight ||
    checked.blocked !== current.blocked
  );
}
