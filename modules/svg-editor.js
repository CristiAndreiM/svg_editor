const STORAGE_KEY = 'svg-editor-drawing';
export class SvgEditor {
    #svgns='http://www.w3.org/2000/svg';
    #svg;
    #drawing;
    #overlay;
    #startPoint;
    #currentShape = null;
    #strokeColor = '#000000';
    #strokeWidth = 2;
    #tool = 'select';
    #dragStart = null;
    #dragOrigin = { x: 0, y: 0};
    #dragMoved = false;
    #currentPath = null;
    /** @type {{x: number, y: number}[]} */
    #pathPoints = [];
    /** @type  {string[]} */
    #history = [];
    #selected = null;
    /** @type {{x: number, y: number}[]} */
    #editPoints = [];
    #dragHandleIndex = null;

    /** @param {HTMLElement} container The element that will hold the editor. */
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
        this.#svg.dataset.activeTool = this.#tool;
        container.appendChild(this.#svg);
        const saved = localStorage.getItem(STORAGE_KEY);
        if(saved) {
            this.#drawing.innerHTML = saved;
        }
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

    /**
     * Reads the translation applied to a shape when it was moved.
     * @param {SVGGraphicsElement} shape
     * @returns {{x: number, y: number}} the offset, or (0, 0) if the shape was never moved
     */
    #getTranslate(shape) {
        const transform = shape.transform.baseVal.consolidate();
        return transform
            ? { x: transform.matrix.e, y: transform.matrix.f }
            : { x: 0, y: 0};
    }

    /** Subscribes to the pointer events used by all the tools. */
    #bindEvents() {
        this.#svg.addEventListener('pointerdown', (event) => {
            if(event.button != 0) return;
            const point = this.#getPoint(event);
            if (this.#tool === 'path') {
                if(!this.#currentPath) {
                    this.#saveState();
                    this.#pathPoints = [point];
                    this.#currentPath = this.#createShape(point.x, point.y);
                    this.#updatePath();
                } else {
                    this.#pathPoints.push(point);
                    this.#updatePath();
                }
                this.#renderPathMarkers();
                return;
            }
           
            if (this.#tool === 'select') {
                if( this.#overlay.contains(event.target) && event.target.tagName === 'circle') {
                    this.#dragHandleIndex = Number(event.target.dataset.index);
                    this.#dragMoved = false;
                    this.#svg.setPointerCapture(event.pointerId);
                    return;
                }
                this.#select(event.target);
                if(this.#selected) {
                    this.#dragStart = point;
                    this.#dragOrigin = this.#getTranslate(this.#selected);
                    this.#dragMoved = false;
                    this.#svg.setPointerCapture(event.pointerId);
                }
                return;
            }
            if (!['line', 'rect', 'ellipse'].includes(this.#tool)) return;
            this.#startPoint = point;
            this.#saveState();
            this.#currentShape = this.#createShape(point.x, point.y);
            this.#svg.setPointerCapture(event.pointerId);
        });

        this.#svg.addEventListener('pointermove', (event) => {
            if(this.#currentPath) {
                this.#updatePath(this.#getPoint(event));
                return;
            }

            if (this.#dragHandleIndex !== null) {
                 if (!this.#dragMoved) {
                    this.#saveState();
                    this.#dragMoved = true;
                }

                const point = this.#getPoint(event);
                const offset = this.#getTranslate(this.#selected);
                this.#editPoints[this.#dragHandleIndex] = { x: point.x - offset.x, y: point.y - offset.y};
                const d = this.#editPoints
                            .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                            .join(' ');
                this.#selected.setAttribute('d', d);

                const circle = this.#overlay.children[this.#dragHandleIndex];
                circle.setAttribute('cx', point.x);
                circle.setAttribute('cy', point.y);
                return;
            }
            if(this.#dragStart) {
                this.#moveSelected(this.#getPoint(event));
                return;
            }

            if(!this.#currentShape) return;
            const point = this.#getPoint(event);

            if(this.#tool === 'rect') {
                this.#currentShape.setAttribute('x', Math.min(this.#startPoint.x, point.x));
                this.#currentShape.setAttribute('y', Math.min(this.#startPoint.y, point.y));
                this.#currentShape.setAttribute('width', Math.abs(this.#startPoint.x - point.x));
                this.#currentShape.setAttribute('height', Math.abs(this.#startPoint.y  -point.y));
            } else if (this.#tool === 'line') {
                this.#currentShape.setAttribute('x2', point.x);
                this.#currentShape.setAttribute('y2', point.y);
            } else if (this.#tool === 'ellipse') {
                this.#currentShape.setAttribute('cx', (this.#startPoint.x + point.x) / 2);
                this.#currentShape.setAttribute('cy', (this.#startPoint.y + point.y) / 2);
                this.#currentShape.setAttribute('rx', Math.abs(point.x - this.#startPoint.x) / 2);
                this.#currentShape.setAttribute('ry', Math.abs(point.y - this.#startPoint.y) / 2);
            }
        });

        this.#svg.addEventListener('dblclick', () => {
            if(this.#tool !== 'path') return;
            this.#pathPoints.pop();
            this.finishPath();
        });
        this.#svg.addEventListener('pointerup', (event) => {
            if (this.#dragHandleIndex !== null) {
                this.#dragHandleIndex = null;
                if(this.#dragMoved)
                    this.#persist();
                return;
            }
           if (this.#dragStart) {
                this.#dragStart = null;
                if (this.#dragMoved) this.#persist();
                return;
           }
           if (!this.#currentShape) return;

           const point = this.#getPoint(event);
           if (point.x === this.#startPoint.x && point.y === this.#startPoint.y) {
                this.#currentShape.remove();
                this.#history.pop();
           }
           this.#currentShape = null;
           this.#persist();
        });
    }

    #renderPathHandles() {
        this.#overlay.innerHTML = '';
        this.#editPoints = [];
        if (!this.#selected || this.#selected.tagName !== 'path') return;

        const d = this.#selected.getAttribute('d') || '';
        const coords = d.match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
        const offset = this.#getTranslate(this.#selected);

        for(let i = 0; i < coords.length; i += 2) {
            const pt = { x: coords[i], y: coords[i+1] };
            this.#editPoints.push(pt);

            const circle = document.createElementNS(this.#svgns, 'circle');
            circle.setAttribute('cx', pt.x + offset.x);
            circle.setAttribute('cy', pt.y + offset.y);
            circle.setAttribute('r', 5);
            circle.setAttribute('fill', 'white');
            circle.setAttribute('stroke', 'steelblue');
            circle.setAttribute('stroke-width', 2);
            circle.dataset.index = String(this.#editPoints.length - 1);
            this.#overlay.appendChild(circle); 
        }
    }
    /** @returns {string} a standalone SVG document with the current drawing */
    #buildSvgMarkup() {
        const { width, height } = this.#svg.getBoundingClientRect();
        return `<svg xmlns="${this.#svgns}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${this.#serialize()}</svg>`;
    }

    /**
     *  @param {Blob} blob
     *  @param {string} filename
     */
    #download(blob, filename) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }

    /** Downloads the drawing as drawing.svg. */
    exportSvg() {
        const markup = this.#buildSvgMarkup();
        const blob = new Blob([markup], { type: 'image/svg+xml'});
        this.#download(blob, 'drawing.svg');
    }

    /** @param {'image/png' | 'image/jpeg'} type */
    async exportRaster(type = 'image/png') {
        const svgBlob = new Blob([this.#buildSvgMarkup()], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(svgBlob);

        try {
            const image = new Image();
            image.src = url;
            await image.decode();

            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');

            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);

            context.drawImage(image, 0, 0);

            const filename = type === 'image/jpeg' ? 'drawing.jpg' : 'drawing.png';
            canvas.toBlob((blob) => {
                if (blob) {
                    this.#download(blob, filename);
                }
            }, type);
        } catch (error) {
            console.warn('Could not export the drawing: ', error);
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    /**
     * Rewrites the path that is being drawn.
     * @param {{x: number, y: number}|null} [previewPoint] An extra point that follows the cursor.
     */
    #updatePath(previewPoint = null) {
        if(!this.#currentPath) return;
        const allPoints = previewPoint ? [...this.#pathPoints, previewPoint] : this.#pathPoints;
        const d = allPoints
                .map((p, index) => `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                .join(' ');
        this.#currentPath.setAttribute('d', d);
    }

    /** Ends the path being drawn. A path with fewer than two points is discarded. */
    finishPath() {
        if (!this.#currentPath) return;
        if (this.#pathPoints.length < 2) {
            this.#currentPath.remove();
            this.#history.pop();
        } else {
            this.#updatePath();
        }
        this.#currentPath = null;
        this.#pathPoints = [];
        this.#overlay.replaceChildren();
        this.#persist();
    }

    /**
     * Moves the selected shape while it is dragged.
     * @param {{x: number, y: number}} point The current pointer position.
     */
    #moveSelected(point) {
        let dx = point.x - this.#dragStart.x;
        let dy = point.y - this.#dragStart.y;
        if(!dx && !dy) return;
        if(!this.#dragMoved) {
            this.#saveState();
            this.#dragMoved = true;
        }
        this.#selected.setAttribute('transform', `translate(${this.#dragOrigin.x + dx}, ${this.#dragOrigin.y + dy})`);
        this.#renderPathHandles();
    }

    /**
     * Creates a shape named after the active tool and adds it to the drawing.
     * @param {number} x The x coordinate of the starting point.
     * @param {number} y The y coordinate of the starting point.
     * @returns {SVGElement} The new shape.
     */
    #createShape(x, y) {
        const shape = document.createElementNS(this.#svgns, this.#tool);
        shape.setAttribute('fill', 'none');
        shape.setAttribute('stroke', this.#strokeColor);
        shape.setAttribute('stroke-width', this.#strokeWidth);

        if(this.#tool === 'rect') {
            shape.setAttribute('x', x);
            shape.setAttribute('y', y);
        }
        else if(this.#tool === 'line') {
            shape.setAttribute('x1', x);
            shape.setAttribute('y1', y);
            shape.setAttribute('x2', x);
            shape.setAttribute('y2', y);
        }
        this.#drawing.appendChild(shape);
        return shape;
    }

    /** Saves the current drawing in localStorage. */
    #persist() {
        try{
            localStorage.setItem(STORAGE_KEY, this.#serialize());
        } catch (error) {
            console.warn('Could not save the drawing: ', error);
        }
        
    }

    /** Shows a small dot for every point of the path that is being drawn. */
    #renderPathMarkers() {
        this.#overlay.replaceChildren(...this.#pathPoints.map((point) => {
            const marker = document.createElementNS(this.#svgns, 'circle');
            marker.setAttribute('cx', point.x);
            marker.setAttribute('cy', point.y);
            marker.setAttribute('r', 4);
            marker.setAttribute('fill', 'steelblue');
            return marker;
        }));
    }

    /** Removes every shape. The operation can be undone. */
    clear() {
        this.finishPath();
        this.#saveState();
        this.#drawing.replaceChildren();
        this.#selected = null;
        this.#renderPathHandles();
        this.#persist();
    }

    /** @returns {string} The markup of the drawing, without the selection highlight. */
    #serialize() {
        this.#selected?.removeAttribute('stroke-dasharray');
        const markup = this.#drawing.innerHTML;
        this.#selected?.setAttribute('stroke-dasharray', '6');
        return markup;
    }

    /** Stores a snapshot of the drawing for undo. Call it before every change. */
    #saveState() { 
       this.#history.push(this.#serialize());
    }

    /**
     * Selects the clicked shape, or clears the selection when something else is clicked.
     * @param {EventTarget | null} element The element under the pointer.
     */
    #select(element) {
        this.#selected?.removeAttribute('stroke-dasharray');

        if(this.#drawing.contains(element) && element !== this.#drawing) {
            this.#selected = element;
            this.#selected.setAttribute('stroke-dasharray', '6');
        } else {
            this.#selected = null;
        }
        this.#renderPathHandles();
    }

    /** Deletes the selected shape. The operation can be undone. */
    deleteSelected() {
        if(!this.#selected) return;
        this.#saveState();
        this.#selected.remove();
        this.#persist();
        this.#selected = null;
        this.#renderPathHandles();
    }
    /** @param {number} steps how many operations to cancel*/
    undo(steps = 1) {
        this.finishPath();
        for(let i = 0; i < steps; i++) {
            if(this.#history.length == 0) break;
            else {
                this.#drawing.innerHTML = this.#history.pop();
            }
        }
        this.#persist();
        this.#selected = null;
        this.#renderPathHandles();
    }

    /** @param {string} color The fill color of the selected shape. */
    setFillColor(color) {
        if(!this.#selected) return;
        this.#saveState();
        this.#selected.setAttribute('fill', color);
        this.#persist();
    }
    /** @param {string} tool */
    setTool(tool ) {
        this.finishPath();
        this.#selected?.removeAttribute('stroke-dasharray');
        this.#selected = null;
        this.#renderPathHandles();
        this.#tool = tool;
        this.#svg.dataset.activeTool = tool;
    }

    /** @param {string} color */
    setStrokeColor(color) {
        this.#strokeColor = color;
        if(!this.#selected) return;
        this.#saveState();
        this.#selected.setAttribute('stroke', color);
         this.#persist();
    }

    /** @param {number} width*/
    setStrokeWidth(width) {
        this.#strokeWidth = width;
        if(!this.#selected) return;
        this.#saveState();
        this.#selected.setAttribute('stroke-width', width);
        this.#persist();
    }
}
