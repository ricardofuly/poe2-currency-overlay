const assert = require('node:assert/strict');
const { boundsFor, createFloorWindow } = require('../renderer/item/floor-window');
const area = { x: -1920, y: 30, width: 1920, height: 1050 };
for (const x of [-1920, -960, -1]) {
  for (const y of [30, 500, 1079]) {
    const b = boundsFor({ x, y }, area);
    assert(b.x >= area.x && b.x + b.width <= 0);
    assert(b.y >= area.y && b.y + b.height <= 1080);
    assert(x < b.x || y < b.y || x > b.x + b.width || y > b.y + b.height);
  }
}
let point = { x: -960, y: 500 };
assert(boundsFor(point, area, { x: -950, y: 30, width: 500, height: 900 }).x < point.x);
let popup;
class Window {
  constructor(opts) {
    assert(opts.transparent && !opts.focusable && !opts.show);
    popup = this;
    this.webContents = { isLoading: () => false, send: (_, d) => { this.last = d; } };
  }
  setAlwaysOnTop() {}
  setIgnoreMouseEvents(ignore) { assert(ignore); }
  setBounds() {}
  async loadFile() {}
  isDestroyed() { return false; }
  showInactive() { this.visible = true; }
  hide() { this.visible = false; }
  destroy() {}
}
const floor = createFloorWindow({ BrowserWindow: Window, screen: {
  getCursorScreenPoint: () => point, getDisplayNearestPoint: () => ({ workArea: area })
}});
try {
  const old = floor.begin();
  const id = floor.begin();
  floor.show({ id, loading: true });
  floor.show({ id, loading: false });
  floor.show({ id: old, loading: false });
  assert.equal(popup.last.id, id);
  floor.reveal(popup.webContents, id, true);
  assert(!popup.visible);
  floor.reveal(popup.webContents, id, false);
  assert(popup.visible);
  floor.hide(); // global mousedown
  assert(!popup.visible);
  const next = floor.begin();
  floor.show({ id: next, loading: true });
  floor.reveal(popup.webContents, next, true);
  assert(popup.visible);
  floor.hide();
  floor.show({ id: next, loading: false });
  floor.reveal(popup.webContents, next, false);
  assert(!popup.visible);
  const fresh = floor.begin();
  floor.show({ id: fresh, loading: false });
  floor.reveal(popup.webContents, fresh, false);
  assert(popup.visible);
  point = { x: -650, y: 550 };
  floor.reveal(popup.webContents, fresh, false);
  assert(!popup.visible);
} finally { floor.destroy(); }
console.log('Floor window OK');
