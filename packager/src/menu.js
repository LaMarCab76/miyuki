const { shell, dialog, BrowserWindow } = require('electron');
const fs = require('node:fs/promises');


const menuTemplate = [
    {
        label: 'Ayuda',
        submenu: [
            {
                label: 'Exportar progreso para el escritorio Rust…',
                click: async () => {
                    const window = BrowserWindow.getFocusedWindow();
                    if (!window || !window.webContents.getURL().startsWith('http://localhost:3000/')) return;
                    try {
                        const entries = await window.webContents.executeJavaScript(`Object.fromEntries(
                            Object.entries(localStorage).filter(([key]) =>
                                key.startsWith('/organization/') && key.endsWith('/submission'))
                        )`);
                        const destination = await dialog.showSaveDialog(window, {
                            defaultPath: 'miyuki-progreso.json',
                            filters: [{name: 'Progreso de Miyuki', extensions: ['json']}]
                        });
                        if (!destination.canceled) {
                            await fs.writeFile(destination.filePath, JSON.stringify(entries), {mode: 0o600});
                        }
                    } catch (error) {
                        dialog.showErrorBox('Error al exportar el progreso', error.message);
                    }
                }
            },
            {
                label: 'Sobre Miyuki',
                click: () => {
                    dialog.showMessageBox({type: "info", title: "Sobre Miyuki", message: `
                        Miyuki es un proyecto colaborativo y de código abierto para que puedas instalar una versión
                        minimalista del laboratorio de Mumuki en tu computadora.
                    `})
                }
            },
            {
                label: 'Licencia',
                click: () => {
                    shell.openExternal('https://github.com/flbulgarelli/miyuki/blob/main/LICENSE');
                }
            },
            {
                label: 'Reporte de errores',
                click: () => {
                    shell.openExternal('https://github.com/flbulgarelli/miyuki/issues');
                }
            },
            {
                label: 'Unite a nuestra comunidad en discord',
                click: () => {
                    shell.openExternal('https://discord.gg/Ak4ee7fcSM');
                }
            }
        ]
    }
];

module.exports = menuTemplate;