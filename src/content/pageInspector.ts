export interface PageInfo {
    title: string;
    url: string;
    elementCount: number;
}

export function getPageInfo(): PageInfo {
    return {
        title: document.title,
        url: window.location.href,
        elementCount: document.querySelectorAll("*").length
    };
}