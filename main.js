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
        console.log(button.dataset.tool);
    });
});