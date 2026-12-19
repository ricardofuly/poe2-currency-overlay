// Electron main process. All positions are in desktop DIPs, including negative monitor origins.
const path = require('path');
const WIDTH = 296, HEIGHT = 108, GAP = 22;

function boundsFor(point, area, panel) {
  const width = Math.min(WIDTH, area.width), height = Math.min(HEIGHT, area.height);
  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
  const xs = [point.x + GAP, point.x - GAP - width];
  const ys = [point.y - height - GAP, point.y + GAP];
  const candidates = xs.flatMap(x => ys.map(y => ({
    x: clamp(x, area.x, area.x + area.width - width),
    y: clamp(y, area.y, area.y + area.height - height), width, height
  })));
  function cost({ x, y }) {
    const covers = point.x >= x && point.x <= x + width && point.y >= y && point.y <= y + height;
    const overlap = panel ? Math.max(0, Math.min(x + width, panel.x + panel.width) - Math.max(x, panel.x))
      * Math.max(0, Math.min(y + height, panel.y + panel.height) - Math.max(y, panel.y)) : 0;
    return (covers ? width * height + 1 : 0) + overlap;
  }
  return candidates.sort((a, b) => cost(a) - cost(b))[0];
}

function createFloorWindow({ BrowserWindow, screen }) {
  let popup, current, timer, sequence = 0;
  function hide() {
    current = null;
    clearInterval(timer);
    if (popup && !popup.isDestroyed()) popup.hide();
  }
  function begin() {
    hide();
    current = { id: ++sequence, point: screen.getCursorScreenPoint(), until: Date.now() + 15000 };
    return current.id;
  }
  function check() {
    if (!current) return false;
    const p = screen.getCursorScreenPoint();
    if (Date.now() >= current.until || Math.hypot(p.x - current.point.x, p.y - current.point.y) > 80) {
      hide();
      return false;
    }
    return true;
  }
  function show(data, panel) {
    if (!current || data?.id !== current.id || !check()) return;
    if (!data.loading) current.until = Date.now() + 5000;
    clearInterval(timer);
    timer = setInterval(check, 100);
    const point = current.point;
    const bounds = boundsFor(point, screen.getDisplayNearestPoint(point).workArea, panel);
    if (!popup || popup.isDestroyed()) {
      popup = new BrowserWindow({
        ...bounds, show: false, frame: false, transparent: true, focusable: false,
        skipTaskbar: true, resizable: false, hasShadow: false, alwaysOnTop: true,
        webPreferences: { preload: path.join(__dirname, 'floor-preload.js'), sandbox: true,
          contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
      });
      popup.setIgnoreMouseEvents(true);
      popup.setAlwaysOnTop(true, 'screen-saver');
      popup.loadFile(path.join(__dirname, 'floor.html')).catch(hide);
    }
    const paint = () => {
      if (current?.data !== data || popup.isDestroyed() || !check()) return;
      popup.setBounds(bounds);
      popup.webContents.send('floor-paint', data);
    };
    current.data = data;
    if (popup.webContents.isLoading()) popup.webContents.once('did-finish-load', paint);
    else paint();
  }
  function reveal(sender, id, loading) {
    if (current?.id === id && current.data?.loading === loading && sender === popup?.webContents && check()) {
      popup.showInactive();
    }
  }
  function destroy() {
    hide();
    if (popup && !popup.isDestroyed()) popup.destroy();
  }
  return { begin, show, reveal, hide, destroy };
}
module.exports = { boundsFor, createFloorWindow };
