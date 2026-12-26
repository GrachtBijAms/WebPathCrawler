// chrome.action.onClicked.addListener(async (tab) => {
//     if (!tab.id) {
//         return;
//     }

//     try {
//         const response = await chrome.tabs.sendMessage(tab.id, {
//             type: 'START_INSPECTION'
//         });

//         console.log('WebPathCrawler:', response);
//     } catch (error) {
//         console.error(
//             'Could not start inspection. Try refreshing the webpage.',
//             error
//         );
//     }
// });

chrome.sidePanel.setPanelBehavior({
    openPanelOnActionClick: true
}).catch(console.error);