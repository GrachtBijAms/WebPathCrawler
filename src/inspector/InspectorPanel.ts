
export class InspectorPanel {
private host: HTMLDivElement;
private shadowRoot: ShadowRoot;
private panel: HTMLDivElement;
private contentArea: HTMLDivElement;
private minimized: boolean = false;

    constructor() {
    this.host = document.createElement('div');
    this.host.setAttribute('data-webpathcrawler-ui', 'true');

    this.shadowRoot = this.host.attachShadow({ mode: 'closed' });

    this.panel = document.createElement('div');
    this.contentArea = document.createElement('div');

        // Main panel styling
        Object.assign(this.panel.style, {
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            width: '380px',
            padding: '0',
            backgroundColor: '#1e1e1e',
            color: '#ffffff',
            border: '1px solid #444',
            borderRadius: '12px',
            zIndex: '2147483647',
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            overflow: 'hidden',
            display: 'none'
        });

        // Header
        const header = document.createElement('div');

        Object.assign(header.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            backgroundColor: '#252526',
            borderBottom: '1px solid #444'
        });

        const brand = document.createElement('div');

        Object.assign(brand.style, {
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontWeight: 'bold',
            fontSize: '14px'
        });

        const status = document.createElement('span');
        status.textContent = '●';
        status.style.color = '#4caf50';

        const title = document.createElement('span');
        title.textContent = 'WebPathCrawler';

        brand.append(status, title);

        // Minimize button
        const minimizeButton = document.createElement('button');
        minimizeButton.textContent = '−';

        Object.assign(minimizeButton.style, {
            background: 'transparent',
            color: '#ffffff',
            border: 'none',
            fontSize: '20px',
            cursor: 'pointer'
        });

minimizeButton.onclick = () => {
    this.minimized = !this.minimized;

    this.contentArea.style.display =
        this.minimized ? 'none' : 'block';

    this.panel.style.width =
        this.minimized ? '190px' : '380px';

    minimizeButton.textContent =
        this.minimized ? '+' : '−';

    header.style.borderBottom =
        this.minimized ? 'none' : '1px solid #444';

    header.style.padding =
        this.minimized ? '10px 12px' : '12px 16px';
};

        header.append(brand, minimizeButton);

        // Content area
        Object.assign(this.contentArea.style, {
            padding: '16px',
            maxHeight: '450px',
            overflowY: 'auto'
        });
this.panel.append(header, this.contentArea);
this.shadowRoot.appendChild(this.panel);

document.body.appendChild(this.host);
    }


show(
    relativeXPath: string,
    absoluteXPath: string,
    relativeUnique: boolean,
    absoluteUnique: boolean,
    relativeStability: number,
    absoluteStability: number,
    onInspectAnother: () => void
): void {
    this.panel.style.display = 'block';
    this.contentArea.style.display = 'block';
    this.minimized = false;

    const header = this.panel.firstElementChild as HTMLDivElement;
    const minimizeButton = header.querySelector('button')!;

    this.panel.style.width = '380px';
    minimizeButton.textContent = '−';
    header.style.borderBottom = '1px solid #444';
    header.style.padding = '12px 16px';

    this.contentArea.replaceChildren();

    // Create a reusable XPath section
    const createXPathSection = (
        title: string,
        xpath: string,
        unique: boolean,
        stability: number
    ) => {
        const section = document.createElement('div');
        section.style.marginBottom = '20px';

        const heading = document.createElement('h3');
        heading.textContent = title;
        heading.style.fontSize = '14px';
        heading.style.marginBottom = '8px';

        const xpathBox = document.createElement('div');
        xpathBox.textContent = xpath;

        Object.assign(xpathBox.style, {
            backgroundColor: '#252526',
            padding: '10px',
            borderRadius: '6px',
            fontSize: '12px',
            wordBreak: 'break-all',
            color: '#d4d4d4'
        });

        const metadata = document.createElement('p');
        metadata.textContent =
            `Uniqueness: ${unique ? 'Unique' : 'Not unique'} | Stability: ${stability}/100`;

        metadata.style.fontSize = '11px';
        metadata.style.color = '#aaa';

        const copyButton = document.createElement('button');
        copyButton.textContent = 'Copy';

        Object.assign(copyButton.style, {
            padding: '7px 12px',
            backgroundColor: '#007acc',
            color: '#fff',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
        });

        copyButton.onclick = async () => {
            try {
                await navigator.clipboard.writeText(xpath);
                copyButton.textContent = 'Copied!';
                setTimeout(() => {
                    copyButton.textContent = 'Copy';
                }, 1500);
            } catch (error) {
                console.error('Could not copy XPath:', error);
                copyButton.textContent = 'Copy failed';
            }
        };

        section.append(heading, xpathBox, metadata, copyButton);

        return section;
    };

    this.contentArea.append(
        createXPathSection(
            'Relative XPath',
            relativeXPath,
            relativeUnique,
            relativeStability
        ),
        createXPathSection(
            'Absolute XPath',
            absoluteXPath,
            absoluteUnique,
            absoluteStability
        )
    );

    // Action buttons
    const buttonContainer = document.createElement('div');

    Object.assign(buttonContainer.style, {
        display: 'flex',
        gap: '8px'
    });

    const inspectButton = document.createElement('button');
    inspectButton.textContent = 'Inspect Another';

    Object.assign(inspectButton.style, {
        flex: '1',
        padding: '10px',
        backgroundColor: '#007acc',
        color: '#fff',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer'
    });

    inspectButton.onclick = () => {
        this.hide();
        onInspectAnother();
    };

    const closeButton = document.createElement('button');
    closeButton.textContent = 'Close';

    Object.assign(closeButton.style, {
        padding: '10px 16px',
        backgroundColor: '#3a3a3a',
        color: '#fff',
        border: '1px solid #555',
        borderRadius: '6px',
        cursor: 'pointer'
    });

    closeButton.onclick = () => this.hide();

    buttonContainer.append(inspectButton, closeButton);
    this.contentArea.appendChild(buttonContainer);
}


    hide(): void {
        this.panel.style.display = 'none';
    }

    destroy(): void {
        this.host.remove();
    }
}
