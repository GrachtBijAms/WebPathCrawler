export class HighlightManager {
    private overlay: HTMLDivElement;

    constructor() {
        this.overlay = document.createElement('div');
        
        this.overlay.style.position = 'fixed';
        this.overlay.style.pointerEvents = 'none';
        this.overlay.style.zIndex = '2147483647';
        this.overlay.style.border = '2px solid #2196f3';
        this.overlay.style.backgroundColor = 'rgba(33, 150, 243, 0.12)';
        this.overlay.style.boxSizing = 'border-box';
this.overlay.style.display = 'none';
        document.body.appendChild(this.overlay);
    }

    show(element: HTMLElement): void {
        const rect = element.getBoundingClientRect();
        this.overlay.style.display = 'block';
        this.overlay.style.top = `${rect.top}px`;
        this.overlay.style.left = `${rect.left}px`;
        this.overlay.style.width = `${rect.width}px`;
        this.overlay.style.height = `${rect.height}px`;
    }
    hide(): void {
    this.overlay.style.display = 'none';
}
destroy(): void {
    this.overlay.remove();
}
}