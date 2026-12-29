const SETTLE_MS = 1_000;

const channel =
  typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("dicenode-archive");

export function tellOtherTabs() {
  channel?.postMessage("changed");
}

export function onChangeInOtherTab(refresh: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  channel?.addEventListener("message", () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, SETTLE_MS);
  });
}
