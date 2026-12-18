import { SvgEditor } from "./modules/svg-editor.js";


const container = document.getElementById('canvas-container');
const editor = new SvgEditor(container);
const toolButtons = document.querySelectorAll('[data-tool]')

toolButtons.forEach((button) => {
    button.addEventListener('click', () => {
        toolButtons.forEach((btn) => {
            btn.classList.remove('active');
        });

        button.classList.add('active');
        editor.setTool(button.dataset.tool);
    });
});

document.getElementById('stroke-color').addEventListener('change', (event) => {
    editor.setStrokeColor(event.target.value);
});

document.getElementById('stroke-width').addEventListener('change', (event) => {
    editor.setStrokeWidth(Number(event.target.value));
});

document.getElementById('fill-color').addEventListener('change', (event) => {
    editor.setFillColor(event.target.value);
});

document.getElementById('undo').addEventListener('click', () => {
    const undo_steps = document.getElementById('undo-steps');

    editor.undo(Number(undo_steps.value));
});

document.getElementById('delete').addEventListener('click', () => {
    editor.deleteSelected();
});

document.getElementById('save-svg').addEventListener('click', () => {
    editor.exportSvg();
});

document.getElementById('export-png').addEventListener('click', () => {
    editor.exportRaster('image/png');
})

document.getElementById('export-jpeg').addEventListener('click', () => {
    editor.exportRaster('image/jpeg');
})
document.addEventListener('keydown', (event) => {
    if(event.ctrlKey && event.key === 'z') {
        event.preventDefault();
        editor.undo();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Delete') {
        editor.deleteSelected();
    }
});

document.addEventListener('keydown', (event) => {
    if(event.key === 'Enter') {
        editor.finishPath();
    }
})