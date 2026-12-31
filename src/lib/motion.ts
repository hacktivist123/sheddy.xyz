export const motionOK = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;

export const saveData = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true ||
  matchMedia("(prefers-reduced-data: reduce)").matches;
