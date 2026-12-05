const { app, BrowserWindow, session, protocol, net, ipcMain } = require('electron');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
let virtualCameraProcess = null;

ipcMain.handle('virtualcam:start', async () => {
  if (virtualCameraProcess && virtualCameraProcess.exitCode === null) return { ok: true, device: 'Head Frame' };
  const worker = app.isPackaged
    ? path.join(process.resourcesPath, 'virtualcam', 'headframe-vcam.exe')
    : path.join(__dirname, 'virtualcam', 'headframe-vcam.exe');
  return await new Promise(resolve => {
    const child = spawn(worker, [], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    virtualCameraProcess = child;
    let output = '', settled = false;
    const finish = result => { if (!settled) { settled = true; resolve(result); } };
    const timer = setTimeout(() => { child.kill(); finish({ ok: false, error: 'Virtual camera did not start in time.' }); }, 12000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      output += chunk;
      const lines = output.split(/\r?\n/); output = lines.pop() || '';
      for (const line of lines) {
        if (line.startsWith('READY|')) { clearTimeout(timer); finish({ ok: true, device: 'Head Frame' }); }
        else if (line.startsWith('ERROR|')) { clearTimeout(timer); finish({ ok: false, error: line.slice(6) }); }
      }
    });
    child.stderr.on('data', data => { output += data.toString(); });
    child.on('error', error => { clearTimeout(timer); finish({ ok: false, error: error.message }); });
    child.on('exit', code => {
      if (virtualCameraProcess === child) virtualCameraProcess = null;
      if (!settled) { clearTimeout(timer); finish({ ok: false, error: output.trim() || `Virtual camera exited (${code}). Install the Head Frame camera driver, then restart this app.` }); }
    });
  });
});
ipcMain.on('virtualcam:frame', (_event, frame) => {
  const child = virtualCameraProcess;
  if (!child || child.exitCode !== null || !child.stdin.writable || child.stdin.writableLength > 2_000_000) return;
  const payload = Buffer.from(frame);
  const packet = Buffer.allocUnsafe(4 + payload.length);
  packet.writeUInt32LE(payload.length, 0); payload.copy(packet, 4);
  child.stdin.write(packet);
});
ipcMain.on('virtualcam:stop', () => {
  if (virtualCameraProcess && virtualCameraProcess.exitCode === null) virtualCameraProcess.stdin.end();
});
app.on('before-quit', () => {
  if (virtualCameraProcess && virtualCameraProcess.exitCode === null) virtualCameraProcess.stdin.end();
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 820, minWidth: 760, minHeight: 620,
    backgroundColor: '#080d0b', title: 'Head Frame',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadURL('app://headframe/index.html');
}

app.whenReady().then(() => {
  const root = path.join(app.getAppPath(), 'dist');
  protocol.handle('app', request => {
    const url = new URL(request.url);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const file = path.resolve(root, '.' + pathname);
    if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  const ses = session.defaultSession;
  ses.setPermissionCheckHandler((_wc, permission) => permission === 'media');
  ses.setPermissionRequestHandler((_wc, permission, callback) => callback(permission === 'media'));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
