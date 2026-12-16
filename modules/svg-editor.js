export class SvgEditor {
    #svgns='http://www.w3.org/2000/svg';
    #svg;
    #drawing;
    #overlay;
    #startPoint;
    #currentShape = null;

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
        this.#bindEvents();
    }

    /**
     * @param {PointerEvent} event
     * @returns {{x: number, y: number}} position inside the SVG
     */
    #getPoint(event) {
        const bounds = this.#svg.getBoundingClientRect();
        return {
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top
        };
    }

    #bindEvents() {
        this.#svg.addEventListener('pointerdown', (event) => {
            const point = this.#getPoint(event);
            this.#startPoint = point;
            this.#currentShape = this.#createRect(point.x, point.y);
            this.#svg.setPointerCapture(event.pointerId);
        });

        this.#svg.addEventListener('pointermove', (event) => {
            if(!this.#currentShape) return;
            const point = this.#getPoint(event);

            this.#currentShape.setAttribute('x', Math.min(this.#startPoint.x, point.x));
            this.#currentShape.setAttribute('y', Math.min(this.#startPoint.y, point.y));
            this.#currentShape.setAttribute('width', Math.abs(this.#startPoint.x - point.x));
            this.#currentShape.setAttribute('height', Math.abs(this.#startPoint.y  -point.y));
        });

        this.#svg.addEventListener('pointerup', () => {
            this.#currentShape = null;
        })
    }

    #createRect(x, y) {
        const rect = document.createElementNS(this.#svgns, 'rect');
        rect.setAttribute('x', x);
        rect.setAttribute('y', y);
        rect.setAttribute('fill', 'none');
        rect.setAttribute('stroke', 'black');
        this.#drawing.appendChild(rect);
        return rect;
    }
}