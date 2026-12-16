export class SvgEditor {
    #svgns='http://www.w3.org/2000/svg';
    #svg;
    #drawing;
    #overlay;
    /** @param {HTMLElement} container */
    constructor(container) {
        this.#svg = document.createElementNS(this.#svgns, 'svg');
        this.#svg.setAttribute('width', '100%');
        this.#svg.setAttribute('height', '100%');

        this.#drawing=document.createElementNS(this.#svgns, 'g');
        this.#drawing.setAttribute('id', 'drawing');

        this.#overlay=document.createElementNS(this.#svgns, 'g');
        this.#overlay.setAttribute('id', 'overlay');
 
        this.#svg.appendChild(this.#drawing);
        this.#svg.appendChild(this.#overlay);
        container.appendChild(this.#svg);
    }
}