chrome.action.onClicked.addListener((tab) => {
  chrome.windows.create({
    url: chrome.runtime.getURL('index.html?tab=' + tab.id),
    type: 'popup',
    width: 1140,
    height: 830,
  });
});
