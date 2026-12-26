
export interface ShadowDOMPath {
    hosts: Element[];
    isInsideShadowDOM: boolean;
}

export class ShadowDOMLocator {

    getPath(element: Element): ShadowDOMPath {
        const hosts: Element[] = [];
        let current: Node = element;

        while (true) {
            const root = current.getRootNode();

            if (!(root instanceof ShadowRoot)) {
                break;
            }

            hosts.unshift(root.host);
            current = root.host;
        }

        return {
            hosts,
            isInsideShadowDOM: hosts.length > 0
        };
    }

    buildLocator(
        element: Element,
        innerLocator: string,
        type: 'css' | 'xpath'
    ): string {
        const path = this.getPath(element);

        if (!path.isInsideShadowDOM) {
            return innerLocator;
        }

        const segments = path.hosts.map(host => {
            const selector = this.getHostSelector(host);
            return `${type}=${selector}`;
        });

        segments.push(`${type}=${innerLocator}`);

        return segments.join(' >>> ');
    }

    private getHostSelector(host: Element): string {
        if (host.id) {
            return `#${CSS.escape(host.id)}`;
        }

        for (const attribute of [
            'data-testid',
            'data-test',
            'data-cy'
        ]) {
            const value = host.getAttribute(attribute);

            if (value) {
                return `${host.tagName.toLowerCase()}[${attribute}="${CSS.escape(value)}"]`;
            }
        }

        return host.tagName.toLowerCase();
    }
}
