let pending: Promise<ReturnType<typeof import("./postcard").postcard>> | undefined;

// The scroll reveal and the first tap can request the same form concurrently.
export function loadPostcard() {
  return pending ??= import("./postcard").then(({ postcard }) => postcard());
}
