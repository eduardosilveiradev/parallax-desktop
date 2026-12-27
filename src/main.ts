import { app, BrowserWindow, ipcMain, dialog, protocol, net } from 'electron';
import { autoUpdater } from 'electron-updater';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
const { createBridge } = require('./bridge.cjs');

const isDev = !app.isPackaged && process.env.FORCE_PROD !== 'true';
let daemonBridge: ReturnType<typeof createBridge> | null = null;

// Register the app protocol early
protocol.registerSchemesAsPrivileged([
    { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);



async function startDaemon() {
    if (!isDev) {
        // Packaged releases continue to use the existing bundled daemon.
        const logDir = path.join(os.homedir(), '.parallax');
        fs.mkdirSync(logDir, { recursive: true });
        const log = fs.openSync(path.join(logDir, 'daemon.log'), 'a');
        const child = spawn(process.execPath, [path.join(process.resourcesPath, 'daemon/dist/server.js')], {
            windowsHide: true, detached: process.platform !== 'win32', stdio: ['ignore', log, log],
            env: { ...process.env, PORT: '3555', ELECTRON_RUN_AS_NODE: '1' },
        });
        fs.closeSync(log);
        let spawnError: Error | null = null;
        child.on('error', error => { spawnError = error; });
        daemonBridge = { close: async () => {
            if (child.exitCode !== null || !child.pid) return;
            if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
            else { try { process.kill(-child.pid, 'SIGTERM'); } catch {} }
        } };
        const started = Date.now();
        while (Date.now() - started < 30000) {
            if (spawnError) throw spawnError;
            if (child.exitCode !== null) throw new Error('The bundled Parallax daemon stopped. Check ~/.parallax/daemon.log.');
            try {
                const response = await net.fetch('http://localhost:3555/ping', { signal: AbortSignal.timeout(1000) });
                if (response.ok) return;
            } catch { /* Wait for the bundled server to bind its port. */ }
            await new Promise(resolve => setTimeout(resolve, 150));
        }
        throw new Error('The bundled Parallax daemon did not start within 30 seconds. Check ~/.parallax/daemon.log.');
    }
    // Browser-only testing can start the same bridge with `pnpm dev:bridge`.
    if (process.env.PARALLAX_EXTERNAL_BRIDGE === '1') {
        const response = await net.fetch('http://localhost:3555/ping', {
            headers: { Origin: 'http://localhost:3000' }, signal: AbortSignal.timeout(30000),
        });
        if (!response.ok || (await response.json()).provider !== 'codex') {
            throw new Error('Start the Codex desktop bridge before launching with PARALLAX_EXTERNAL_BRIDGE=1.');
        }
        return;
    }
    daemonBridge = createBridge({ root: process.env.PARALLAX_WORKSPACE || process.cwd() });
    await daemonBridge.listen(3555);
}

let mainWindow: BrowserWindow | null = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        frame: false, // Frameless window
        webPreferences: {
            preload: path.join(app.getAppPath(), 'dist/preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
        icon: path.join(app.getAppPath(), 'assets/icon.png')
    });

    mainWindow.on('maximize', () => {
        mainWindow?.webContents.send('window-maximized', true);
    });

    mainWindow.on('unmaximize', () => {
        mainWindow?.webContents.send('window-maximized', false);
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(async () => {
    // 1. Create window and show "Starting Engine" screen
    createWindow();
    
    // In dev, __dirname is src/dist. In prod, it's dist/
    const prenextDir = path.join(__dirname, '..', 'prenextview');
    mainWindow?.loadFile(path.join(prenextDir, 'starting.html'));

    // 2. Start the daemon server
    try {
        await startDaemon();
    } catch (error) {
        dialog.showErrorBox('Parallax could not start', error instanceof Error ? error.message : String(error));
        app.quit();
        return;
    }
    console.log('Daemon is ready, transitioning to Next.js splash...');

    // 4. Handle the app protocol for static files
    protocol.handle('app', (request) => {
        const url = new URL(request.url);
        let pathname = url.pathname;

        if (pathname === '/' || pathname === '') {
            pathname = '/index.html';
        }

        const baseDir = app.isPackaged
            ? path.join(app.getAppPath(), '../web-out')
            : path.join(app.getAppPath(), '../web/out');

        const filePath = path.join(baseDir, pathname);

        return net.fetch(pathToFileURL(filePath).toString());
    });

    // 5. Navigate to the main app or Next.js splash
    if (isDev) {
        mainWindow?.loadFile(path.join(prenextDir, 'index.html'));
        setTimeout(() => {
            console.log('Transitioning to main Next.js app...');
            mainWindow?.loadURL('http://localhost:3000');
        }, 3000); // Give Next.js more time to boot
    } else {
        mainWindow?.loadURL('app://localhost/index.html');
    }

    if (app.isPackaged) {
        autoUpdater.checkForUpdatesAndNotify();
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

let closingBridge = false;
app.on('before-quit', (event) => {
    if (!daemonBridge || closingBridge) return;
    event.preventDefault();
    closingBridge = true;
    const bridge = daemonBridge;
    daemonBridge = null;
    void bridge.close().finally(() => app.quit());
});

process.on('SIGINT', () => {
    app.quit();
});

process.on('SIGTERM', () => {
    app.quit();
});

// Basic IPC for window controls (since it's frameless, we need minimize/maximize/close)
ipcMain.on('window-minimize', () => {
    mainWindow?.minimize();
});

ipcMain.on('window-toggle-maximize', () => {
    if (mainWindow?.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow?.maximize();
    }
});

ipcMain.on('window-close', () => {
    mainWindow?.close();
});

ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
        properties: ['openDirectory']
    });
    if (result.canceled) return null;
    return result.filePaths[0];
});
