export function throttle<Args extends unknown[]>(
  callback: (...args: Args) => void,
  interval: number,
) {
  let lastRun = -Infinity;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let latestArgs: Args;

  const run = () => {
    timer = undefined;
    lastRun = performance.now();
    callback(...latestArgs);
  };

  const throttled = (...args: Args) => {
    latestArgs = args;
    if (timer !== undefined) return;

    const remaining = interval - (performance.now() - lastRun);
    if (remaining <= 0) run();
    else timer = setTimeout(run, remaining);
  };

  throttled.cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    lastRun = -Infinity;
  };

  return throttled;
}
