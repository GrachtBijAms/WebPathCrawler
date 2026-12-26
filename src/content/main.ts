import { getPageInfo } from './pageInspector';
import { ElementInspector } from '../inspector/ElementInspector';

console.log('🚀 WebPathCrawler content script injected!');
const inspector = new ElementInspector();

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    console.log('📩 Message received:', message);
    if (message.type === 'GET_PAGE_INFO') {
        sendResponse(getPageInfo());
    }
    if (message.type === 'START_INSPECTION') {
    inspector.start();
    sendResponse({ status: 'started' });
}

if (message.type === 'STOP_INSPECTION') {
    inspector.stop();
    sendResponse({ status: 'stopped' });
}

    return true;
});