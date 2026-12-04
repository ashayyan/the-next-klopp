// Run an async action at most once at a time (WR-03). A second call made while the first is still
// running resolves at once with nothing done, so a double click on "Finish the wrap-up" cannot count
// the chapter twice. The guard opens again when the action settles, whether it resolved or threw.

/** `action` wrapped so a call that arrives while one is running does nothing. */
export function singleFlight<Args extends unknown[]>(
  action: (...args: Args) => Promise<void>,
): (...args: Args) => Promise<void> {
  let busy = false;
  return async (...args) => {
    if (busy) return;
    busy = true;
    try {
      await action(...args);
    } finally {
      busy = false;
    }
  };
}
