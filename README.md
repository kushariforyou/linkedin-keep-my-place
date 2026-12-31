# LinkedIn Jobs - Keep My Place

A Tampermonkey userscript for reading and applying to jobs on LinkedIn.

LinkedIn shortens job descriptions behind a "more" button. If you open the full text, click **Apply**, and then come back from the application tab, LinkedIn refreshes the job, closes the description and leaves you near the bottom of the page.

This script:

- opens the full "About the job" text automatically
- keeps it open when you switch tabs and come back
- keeps your scroll position

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/).
2. Create a new script, paste in the contents of `linkedin-keep-my-place.user.js`, and save.
3. Reload any LinkedIn tabs that are already open.

## Settings

Edit these near the top of the script:

| Setting | Default | What it does |
|---|---|---|
| `AUTO_EXPAND` | `true` | Opens the full job description on every job |
| `BLOCK_REFRESH` | `true` | Stops LinkedIn from refreshing the job when you return to the tab |
| `RESTORE_WINDOW_MS` | `10000` | How long after you return the script watches for a closed description and reopens it |

## How it works

LinkedIn listens for the browser's `visibilitychange` event and refreshes the job when the tab becomes visible. On `/jobs` pages, the script stops that event before LinkedIn sees it. If the description closes some other way while you are gone, the script reopens it and returns you to your saved position, unless you have already started scrolling or clicking.

The script makes no network requests and stores nothing.

## Limitations

Built against the standalone job page (`/jobs/view/...`). LinkedIn changes its layout often, and other views, such as search results, may use different markup.
