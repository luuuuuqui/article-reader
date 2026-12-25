const requestId = new URLSearchParams(location.search).get("request");
const article = document.querySelector("#article");
const title = document.querySelector("#article-title");
const byline = document.querySelector("#article-byline");
const articleBody = document.querySelector("#article-body");
const readerState = document.querySelector("#reader-state");
const sourceLink = document.querySelector("#source-link");
let extractionStarted = false;

if (!requestId) {
  showMessage("Open a page and click the extension icon to start reading.");
} else {
  chrome.storage.onChanged.addListener(handleStorageChange);
  void loadArticle();
}

async function loadArticle() {
  try {
    const stored = await chrome.storage.session.get(requestId);
    handleRequest(stored[requestId]);
  } catch {
    showMessage("Could not load this article. Try opening reading mode again.");
  }
}

function handleStorageChange(changes, areaName) {
  if (areaName !== "session" || !changes[requestId]?.newValue) {
    return;
  }

  handleRequest(changes[requestId].newValue);
}

function handleRequest(request) {
  if (!request) {
    showMessage(
      "This article is no longer available. Open reading mode again.",
    );
    return;
  }

  if (request.status === "loading") {
    showMessage("Extracting article…");
    return;
  }

  if (request.status === "error") {
    showMessage(request.message);
    clearRequest();
    return;
  }

  if (
    request.status !== "captured" ||
    typeof request.html !== "string" ||
    typeof request.sourceUrl !== "string"
  ) {
    showMessage("Could not load this article.");
    clearRequest();
    return;
  }

  if (extractionStarted) {
    return;
  }

  extractionStarted = true;
  void extractArticle(request);
}

async function extractArticle(request) {
  try {
    const { extract } = await import("webxtract");
    const result = await extract(request.html, {
      url: request.sourceUrl,
      formats: ["html"],
    });

    if (!result.html?.trim()) {
      showMessage("No main article was found on this page.");
      return;
    }

    renderArticle(result, request.sourceUrl);
  } catch (error) {
    console.error("could not extract the article", error);
    showMessage(
      "Could not extract this page. Try again after it finishes loading.",
    );
  } finally {
    clearRequest();
  }
}

function clearRequest() {
  chrome.storage.onChanged.removeListener(handleStorageChange);
  void chrome.storage.session.remove(requestId);
}

function renderArticle(data, sourceUrl) {
  title.textContent = data.title || "Untitled article";
  renderByline(data);
  renderSourceLink(sourceUrl);

  try {
    const safeContent = sanitizeHtml(data.html, sourceUrl);
    const firstHeading = safeContent.firstElementChild;
    if (
      firstHeading?.tagName === "H1" &&
      firstHeading.textContent.trim().toLocaleLowerCase() ===
        title.textContent.trim().toLocaleLowerCase()
    ) {
      firstHeading.remove();
    }
    articleBody.replaceChildren(safeContent);
    article.hidden = false;
    readerState.hidden = true;
    document.title = `${title.textContent} — Reading mode`;
  } catch {
    showMessage("The extracted content could not be displayed safely.");
  }
}

function renderByline(data) {
  const details = [];
  if (Array.isArray(data.authors) && data.authors.length > 0) {
    details.push(data.authors.join(", "));
  }
  if (data.publishedAt) {
    details.push(formatDate(data.publishedAt));
  }
  if (data.site) {
    details.push(data.site);
  }

  byline.replaceChildren();
  for (const [index, detail] of details.entries()) {
    if (index > 0) {
      const separator = document.createElement("span");
      separator.className = "byline-divider";
      separator.setAttribute("aria-hidden", "true");
      byline.append(separator);
    }

    const item = document.createElement("span");
    item.textContent = detail;
    byline.append(item);
  }
  byline.hidden = details.length === 0;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(date);
}

function renderSourceLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return;
    }
    sourceLink.href = url.href;
    sourceLink.hidden = false;
  } catch {
    sourceLink.hidden = true;
  }
}

function showMessage(message) {
  article.hidden = true;
  readerState.textContent = message;
  readerState.hidden = false;
}

function sanitizeHtml(html, sourceUrl) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const fragment = document.createDocumentFragment();
  for (const child of parsed.body.childNodes) {
    const safeNode = cloneSafeNode(child, sourceUrl);
    if (safeNode) {
      fragment.append(safeNode);
    }
  }
  return fragment;
}

const allowedTags = new Set([
  "a",
  "blockquote",
  "br",
  "caption",
  "code",
  "del",
  "dd",
  "details",
  "div",
  "dl",
  "dt",
  "em",
  "figcaption",
  "figure",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "img",
  "kbd",
  "li",
  "mark",
  "ol",
  "p",
  "pre",
  "s",
  "samp",
  "span",
  "strong",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "tr",
  "ul",
]);
const blockedTags = new Set([
  "button",
  "embed",
  "form",
  "iframe",
  "input",
  "object",
  "option",
  "script",
  "select",
  "style",
  "template",
  "textarea",
]);
const svgNamespace = "http://www.w3.org/2000/svg";
const allowedSvgTags = new Set([
  "circle",
  "desc",
  "ellipse",
  "g",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "svg",
  "text",
  "title",
  "tspan",
]);
const allowedSvgAttributes = new Set([
  "aria-label",
  "cx",
  "cy",
  "d",
  "fill",
  "font-family",
  "font-size",
  "height",
  "opacity",
  "points",
  "preserveAspectRatio",
  "r",
  "role",
  "rx",
  "ry",
  "stroke",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-width",
  "text-anchor",
  "transform",
  "viewBox",
  "width",
  "x",
  "x1",
  "x2",
  "y",
  "y1",
  "y2",
]);

function cloneSafeNode(node, sourceUrl) {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.nodeValue ?? "");
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const tag = node.tagName.toLowerCase();
  const isSvg = node.namespaceURI === svgNamespace;
  if (isSvg && !allowedSvgTags.has(tag)) {
    return null;
  }

  if (!isSvg && blockedTags.has(tag)) {
    return null;
  }

  if (!isSvg && !allowedTags.has(tag)) {
    const children = document.createDocumentFragment();
    for (const child of node.childNodes) {
      const safeChild = cloneSafeNode(child, sourceUrl);
      if (safeChild) {
        children.append(safeChild);
      }
    }
    return children;
  }

  if (
    tag === "img" &&
    !safeUrl(node.getAttribute("src"), sourceUrl, ["http:", "https:"])
  ) {
    return null;
  }

  const safeElement = isSvg
    ? document.createElementNS(svgNamespace, tag)
    : document.createElement(tag);
  copySafeAttributes(node, safeElement, tag, sourceUrl, isSvg);
  for (const child of node.childNodes) {
    const safeChild = cloneSafeNode(child, sourceUrl);
    if (safeChild) {
      safeElement.append(safeChild);
    }
  }
  return safeElement;
}

function copySafeAttributes(source, target, tag, sourceUrl, isSvg) {
  if (isSvg) {
    for (const name of allowedSvgAttributes) {
      const value = source.getAttribute(name);
      if (value && !/url\s*\(|[<>]/i.test(value)) {
        target.setAttribute(name, value);
      }
    }
    return;
  }

  if (tag === "a") {
    const href = safeUrl(source.getAttribute("href"), sourceUrl, [
      "http:",
      "https:",
      "mailto:",
      "tel:",
    ]);
    if (href) {
      target.setAttribute("href", href);
      target.setAttribute("rel", "noopener noreferrer");
      target.setAttribute("target", "_blank");
    }
  }

  if (tag === "img") {
    const src = safeUrl(source.getAttribute("src"), sourceUrl, [
      "http:",
      "https:",
    ]);
    if (src) {
      target.setAttribute("src", src);
      target.setAttribute("loading", "lazy");
      target.setAttribute("decoding", "async");
      target.setAttribute("referrerpolicy", "no-referrer");
    }
    target.setAttribute("alt", source.getAttribute("alt") ?? "");
  }

  for (const name of ["title", "aria-label"]) {
    const value = source.getAttribute(name);
    if (value) {
      target.setAttribute(name, value);
    }
  }

  if (tag === "td" || tag === "th") {
    for (const name of ["colspan", "rowspan"]) {
      const value = source.getAttribute(name);
      if (value && /^\d{1,2}$/.test(value)) {
        target.setAttribute(name, value);
      }
    }
    if (
      tag === "th" &&
      ["row", "col", "rowgroup", "colgroup"].includes(
        source.getAttribute("scope"),
      )
    ) {
      target.setAttribute("scope", source.getAttribute("scope"));
    }
  }
}

function safeUrl(value, baseUrl, protocols) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value, baseUrl);
    return protocols.includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
