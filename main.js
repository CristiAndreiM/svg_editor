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
        console.log(button.dataset.tool);
    });
});

document.getElementById('stroke-color').addEventListener('input', (event) => {
    editor.setStrokeColor(event.target.value);
});

document.getElementById('stroke-width').addEventListener('input', (event) => {
    editor.setStrokeWidth(Number(event.target.value));
});