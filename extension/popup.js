function openStudio(tab) {
  const url = chrome.runtime.getURL("app.html" + (tab ? "#" + tab : ""));
  chrome.tabs.create({ url });
  window.close();
}

document.getElementById("openConvert").addEventListener("click", () => openStudio("convert"));
document.getElementById("openOptimize").addEventListener("click", () => openStudio("optimize"));
