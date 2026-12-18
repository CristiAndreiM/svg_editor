import { SvgEditor } from "./modules/svg-editor.js";


const container = document.getElementById('canvas-container');
const editor = new SvgEditor(container);
const toolButtons = document.querySelectorAll('[data-tool]')
const hints = {
    select: 'Click a shape to select it, drag to move it, Delete removes it.',
    line: 'Drag to draw a line.',
    rect: 'Drag to draw a rectangle.',
    ellipse: 'Drag to draw an ellipse.',
    path: 'Click to add points. Enter or double click finishes the path.'
};
const help = document.getElementById('help');
help.textContent = hints.select;

toolButtons.forEach((button) => {
    button.addEventListener('click', () => {
        toolButtons.forEach((btn) => {
            btn.classList.remove('active');
        });

        button.classList.add('active');
        editor.setTool(button.dataset.tool);
        help.textContent = hints[button.dataset.tool];
    });
});

document.getElementById('stroke-color').addEventListener('change', (event) => {
    editor.setStrokeColor(event.target.value);
});

document.getElementById('stroke-width').addEventListener('change', (event) => {
    const width = Number(event.target.value);
    if (width >= 1) {
        editor.setStrokeWidth(width);
    }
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
});

document.getElementById('export-jpeg').addEventListener('click', () => {
    editor.exportRaster('image/jpeg');
});

document.getElementById('clear').addEventListener('click', () => {
    if (confirm('Clear the whole drawing? You can still undo it.')) {
        editor.clear();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        editor.undo();
    } else if (event.key === 'Delete') {
        editor.deleteSelected();
    } else if (event.key === 'Enter') {
        editor.finishPath();
    }
});