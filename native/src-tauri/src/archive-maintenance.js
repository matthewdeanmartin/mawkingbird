// Only hosts that ship both commands expose these storage controls.
if (window.top === window) {
  window.__MAWKINGBIRD_ARCHIVE__ = Object.freeze({
    preview: (handle, remote) => window.__TAURI__.core.invoke('archive_purge_preview', {handle, remote}),
    purge: (handle, remote, expectedRows, expectedPayloadBytes) => window.__TAURI__.core.invoke('archive_purge_confirm', {handle, remote, expectedRows, expectedPayloadBytes}),
  });
}
