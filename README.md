# article reader

a cross-browser extension that turns the current page into a clean reading view.

## development

use node.js `20.19+` or `22.12+`.

```sh
npm install
npm run build
```

then load the matching folder from `dist/` as an unpacked extension:

- chromium: open the browser's extensions page, enable developer mode, choose load unpacked, and select `dist/chromium/`.
- firefox or zen: open `about:debugging#/runtime/this-firefox`, choose this firefox, then load temporary add-on and select `dist/firefox/manifest.json`.

## design and behavior

- article extraction runs locally with `webxtract`.
- the reader uses semantic html and custom css.
- the layout keeps a comfortable reading column and quiet controls.
- page content stays in the browser and is not sent to an external service.
- extracted content is filtered before it is rendered.

the reader styles use [github-markdown-css](https://github.com/sindresorhus/github-markdown-css) as a base. the css notice and `webxtract` licenses are copied to `dist/licenses/` during the build.

article images still load from the urls provided by the page. the extractor and the rest of the extension do not send page content to external services.

## license

original project code is licensed under the mit license. see `LICENSE`. third-party components retain their own licenses.
