chrome.action.onClicked.addListener((tab) => {
  void openReader(tab);
});

async function openReader(tab) {
  const requestId = crypto.randomUUID();
  const readerUrl = new URL(chrome.runtime.getURL("reader.html"));
  readerUrl.searchParams.set("request", requestId);

  try {
    await chrome.storage.session.set({
      [requestId]: { status: "loading" },
    });
    await chrome.tabs.create({ url: readerUrl.href });

    if (tab.id == null) {
      throw new Error("the current tab is no longer available");
    }

    const [capturedPage] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        html: document.documentElement?.outerHTML ?? "",
        url: location.href,
      }),
    });

    const { html, url } = capturedPage.result;
    if (!html.trim()) {
      throw new Error("the current page has no html");
    }

    await chrome.storage.session.set({
      [requestId]: {
        status: "captured",
        sourceUrl: url,
        html,
      },
    });
  } catch (error) {
    console.error("could not prepare the article for reading", error);
    try {
      await chrome.storage.session.set({
        [requestId]: {
          status: "error",
          message: getReadableError(error),
        },
      });
    } catch (storageError) {
      console.error("could not save the reader state", storageError);
    }
  }
}

function getReadableError(error) {
  if (error instanceof Error && error.message.includes("No tab with id")) {
    return "This tab is no longer available. Try opening reading mode again.";
  }

  if (
    error instanceof Error &&
    error.message.includes("Cannot access contents")
  ) {
    return "The browser blocked access to this page. Try a regular web page.";
  }

  return "Could not prepare this page for reading. Try again after it finishes loading.";
}
