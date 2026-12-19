export const motionOK = () =>
  !matchMedia("(prefers-reduced-motion: reduce)").matches;
