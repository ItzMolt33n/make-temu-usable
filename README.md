# Make Temu Usable — UI Cleaner

[![Buy me a coffee on Ko-fi](art/coffee-en.svg)](https://ko-fi.com/molt33n)

I came here to buy a dog bed. Why am I spinning a wheel?

**0.2.1 · Experimental.** One button cleans Temu. The same button restores it. Cleaning puts the product, its price and its conditions first on the home page, search, categories, product pages and the cart. Tested on the live store in Mexico with a desktop window. Other regions and languages have only been tested offline.

[Tutorial en español](README.es.md#instalar-paso-a-paso) · [Test evidence](docs/testing.md) · [Privacy](PRIVACY.md)

# [⬇ Download Make Temu Usable 0.2.1 (ZIP)](https://github.com/ItzMolt33n/make-temu-usable/raw/main/make-temu-usable-0.2.1.zip)

## Install step by step

You need Chrome on a computer. It does not work in the Temu app or on a phone. Read [what it hides](#what-it-hides) first.

### 1. Download the ZIP

Click the large link above. Chrome saves `make-temu-usable-0.2.1.zip` in your **Downloads** folder.

### 2. Create a folder for the extension

1. Open **Documents**, or any other place you will not clean up later.
2. Create a new folder and name it `Make Temu Usable`.

Chrome runs the extension from this folder. If you move, rename or delete it, the extension stops working.

### 3. Extract the ZIP into that folder

- **Windows:** right-click the ZIP and choose **Extract All**. Press **Browse**, select the `Make Temu Usable` folder and press **Extract**.
- **Mac:** double-click the ZIP, then move the extracted files into the `Make Temu Usable` folder.

Open the folder and check that you can see a file called `manifest.json`. Windows may show it as `manifest`.

### 4. Turn on Developer mode in Chrome

1. Copy `chrome://extensions`, paste it into the address bar and press Enter. GitHub cannot open that page from a link.
2. Turn on the **Developer mode** switch in the top right corner.

Chrome needs this mode for any extension installed from outside its store. It may remind you that it is on.

### 5. Load the extension

1. Press **Load unpacked**, in the top left corner.
2. Select the `Make Temu Usable` folder, the one that contains `manifest.json`. Choose the folder, not the ZIP.

**Make Temu Usable** now appears in the list.

### 6. Use it on Temu

1. Open [temu.com](https://www.temu.com/), or reload the tabs you already had open. Cleaning is on by default.
2. Press the puzzle piece next to the address bar and open **Make Temu Usable**. Press the pin to keep it in view.
3. Press **Restore Temu** to see the original store. The same button cleans it again.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| "Manifest file is missing or unreadable" | You chose the wrong folder. Choose the one that contains `manifest.json`. |
| **Load unpacked** is not there | Turn on **Developer mode**. |
| Temu looks the same | Reload the Temu tab. Then check that the button says **Restore Temu**, which means cleaning is on. |
| The extension disappeared or shows an error | The folder was moved or deleted. Repeat steps 2 to 5. |

It does not update by itself. See [how to update](#update-restore-or-remove).

## Support the project

MTU is free. If you find it useful, you can [buy me a coffee on Ko-fi](https://ko-fi.com/molt33n). Donating doesn't unlock anything. Independent project, not affiliated with Temu.

## What it hides

Read this before installing. While cleaning is on, MTU hides or folds the following. **Restore Temu** brings everything back.

- **Ads.** Search and category results labelled as ads or sponsored are hidden, not just relabelled. You will see fewer results.
- **Home page.** Everything except the header and the product list. This includes the footer with Temu's legal, privacy and contact links. The cart page hides it too.
- **Product pages.** Similar products, seller and ranking badges, sales counters, countdowns, breadcrumbs, benefit strips, and the order guarantee and secure payment blocks. Reviews, details and secondary prices are folded behind a button. Floating shortcuts for messages and feedback are hidden on every cleaned page.
- **Cart.** Recommendations, countdowns and repeated notices. Totals, discounts, minimums, low stock and price notices stay.
- **Button wording.** "Now -18%! Buy now!" reads "Buy now". Cart buttons read "Buy" and "Pay with PayPal". They are still Temu's own buttons, with their own action.
- **Pop-ups.** MTU closes a promotional dialog with that dialog's own close button, only if it opened by itself. Dialogs you open, and any with fields or options, are left alone.

MTU recognizes promotions by structure and by known wording. Text it does not recognize stays visible. It can still get something wrong: before paying, check the price and conditions on Temu's checkout, which MTU does not touch.

## Try it offline

Open [demo/index.html](demo/index.html) from the **local source folder** in Chrome. Switch to **English**. No server, accounts or dependencies are required. All products, prices and dates are examples. The local file uses the toolbar at the top and starts fresh on reload.

1. The demo starts clean. Read both order minimums. Select **M**, then compare the price and availability.
2. Press **Restore Temu**. Check that the size stays selected and the store presentation returns, including similar products.
3. Press **Clean Temu**. Open **Scenarios** to try out-of-stock, delayed recommendations, a different item, results and mock checkout. Nothing can be purchased.

| Original | Clean |
| --- | --- |
| [![Original, local demo](docs/screens/original.png)](docs/screens/original.png) | [![Clean, local demo](docs/screens/clean.png)](docs/screens/clean.png) |

Both screenshots show the same simulated product in size S. In this demo cleaning keeps the full title, price, terms, selectors, button text, review disclosures and one sponsored item. On Temu, sponsored results are hidden. The crossed-out reference stays visible because it occurs only once. The visible sales badge, the separate repeated discount and similar products are hidden. No totals are calculated.

## The panel

The panel follows Chrome's language: English, Spanish, French, German, Italian or Portuguese, with English as the fallback. The button names the action it will take. **Restore Temu** means cleaning is on. **Clean Temu** means it is off. It reports your setting, not a match on the current tab.

**To connect the real popup to simulated tabs**, load the separate development folder `.test-demo` instead. Generate it with `node tests/dev.cjs` if absent. From the extension's Details, open **Extension options** and duplicate that page. Use the popup to change both tabs together. This development build has its own storage and no site matches. Neither it nor the standalone HTML file shares settings with the packaged extension.

## Update, restore or remove

- To update, download the new ZIP and extract it into the same folder, replacing the old files. Then click **Reload** on the extension card in `chrome://extensions`. Refresh open Temu tabs once after installing or updating. The button needs no reload.
- **Restore Temu** removes every presentation change on open pages. It leaves store data alone.
- Settings from builds with three modes carry over. Original stays off. Light and Focus become on.
- To uninstall, go to `chrome://extensions` and select **Remove**. Remove the development build separately if installed.

## Permissions and limits

- `storage` saves one on/off value locally and synchronizes open tabs within one Chrome profile.
- The main-frame script starts on `https://www.temu.com/*` to handle region changes. It requires recognized catalog routes and structures. On the cart page only the presentation changes. Account, login, addresses, orders, checkout and payment are excluded. No history, cookies or tabs permissions.
- Run only MTU to avoid conflicting presentation changes. Partial language rules cover Spanish, English, French, German, Italian and Portuguese.

## Development

Use Node.js 24, desktop Google Chrome and npm. Development dependencies stay outside the extension. From the source root run the following.

```sh
npm install
node tests/icons.cjs
node tests/run.cjs
node tests/catalog.cjs
```

The suite builds a fresh ZIP, checks its contents, loads the two builds in temporary Chrome profiles and regenerates the local demo screenshots. Run `node tests/package.cjs` for packaging alone. The documents in `docs/` are in Spanish: [tests](docs/testing.md), [compatibility](docs/compatibility.md), [maintenance](docs/maintenance.md), [assets](docs/assets.md) and [roadmap](docs/roadmap.md).

Independent project, unaffiliated with and not endorsed by Temu. Temu is a trademark of its owner. Released under the [MIT license](LICENSE).
