const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
const { startServer } = require('./server');

let win = null;
let origin = '';

// Ask the user to pick a device when the page calls navigator.serial.requestPort()
// (or navigator.usb.requestDevice()). Electron has no built-in chooser.
async function choose(kind, items, label) {
  if (items.length === 0) {
    await dialog.showMessageBox(win, { type: 'info', title: `No ${kind} found`,
      message: `No ${kind} was found.`, detail: 'Check that the radio is on and the cable is plugged in, then try again.' });
    return null;
  }
  const buttons = items.slice(0, 10).map(label);
  buttons.push('Cancel');
  const { response } = await dialog.showMessageBox(win, {
    type: 'question', title: `Select ${kind}`, message: `Select the ${kind} for your radio:`,
    buttons, cancelId: buttons.length - 1, noLink: true,
    detail: 'Pick the entry for your radio or programming cable. Ignore Bluetooth ports ("Standard Serial over Bluetooth").',
  });
  return response < items.length && response < buttons.length - 1 ? items[response] : null;
}

function setupDevices(ses) {
  ses.setPermissionCheckHandler((wc, permission, requestingOrigin) =>
    (permission === 'serial' || permission === 'usb') && requestingOrigin.startsWith(origin));
  ses.setDevicePermissionHandler((d) =>
    (d.deviceType === 'serial' || d.deviceType === 'usb') && d.origin.startsWith(origin));

  ses.on('select-serial-port', async (event, portList, wc, callback) => {
    event.preventDefault();
    const hex4 = (v) => { const n = Number(v); return Number.isNaN(n) ? String(v) : n.toString(16).padStart(4, '0').toUpperCase(); };
    const label = (p) => `${p.displayName || p.portName} (${p.portName}` +
      (p.vendorId ? `, ${hex4(p.vendorId)}:${hex4(p.productId)}` : '') + ')';
    const pick = await choose('serial port', portList, label);
    callback(pick ? pick.portId : '');
  });

  ses.on('select-usb-device', async (event, deviceList, wc, callback) => {
    event.preventDefault();
    const label = (d) => `${d.productName || 'USB device'} (${d.vendorId.toString(16)}:${d.productId.toString(16)})`;
    const pick = await choose('USB device', deviceList, label);
    callback(pick ? pick.deviceId : undefined);
  });
}

async function createWindow() {
  const { port } = await startServer(path.join(__dirname, 'app'));
  origin = `http://localhost:${port}`;
  win = new BrowserWindow({
    width: 1280, height: 860, title: 'RadioFoundry Desktop',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  // No menu bar, except on macOS where Cmd+Q and copy/paste need one.
  Menu.setApplicationMenu(process.platform === 'darwin'
    ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    : null);
  win.on('page-title-updated', (e) => e.preventDefault()); // keep the window title fixed
  setupDevices(win.webContents.session);

  // Anything that is not our local site opens in the normal browser.
  const external = (url) => { if (!url.startsWith(origin)) { shell.openExternal(url); return true; } return false; };
  win.webContents.setWindowOpenHandler(({ url }) => (external(url) ? { action: 'deny' } : { action: 'allow' }));
  win.webContents.on('will-navigate', (e, url) => { if (external(url)) e.preventDefault(); });

  win.loadURL(`${origin}/codeplug/`);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
