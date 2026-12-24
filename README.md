# Article Reader

a Chromium extension that turns the current page into a clean reading view.

## development

Use Node.js `20.19+` or `22.12+`.

```sh
npm install
npm run build
```

Then open `chrome://extensions` or `brave://extensions`, enable Developer mode, and load the `dist/` folder.

## design and behavior

- Article extraction runs locally with `webxtract`.
- The reader uses semantic HTML and custom CSS.
- The layout keeps a comfortable reading column and quiet controls.
- Page content stays in the browser and is not sent to an external service.
- Extracted content is filtered before it is rendered.

The reader styles use [github-markdown-css](https://github.com/sindresorhus/github-markdown-css) as a base. The CSS notice and `webxtract` licenses are copied to `dist/licenses/` during the build.

Article images still load from the URLs provided by the page. The extractor and the rest of the extension do not send page content to external services.

## license

Original project code is licensed under the MIT License. See `LICENSE`. Third-party components retain their own licenses.
