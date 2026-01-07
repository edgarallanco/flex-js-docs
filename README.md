## Blog Feed Script

This script runs the blog feed on the page. Instead of relying on Webflow’s built-in CMS list, it pulls blog content from a centralized data store via an API and renders everything client-side.

The data in that store is automatically refreshed whenever new content is published. A webhook trigger (`https://wchsearch.edgarallan.com/webhook`) updates the data behind the scenes, so the feed always reflects the latest published posts without manual intervention.

Once loaded, the script lets visitors search, filter, and page through posts smoothly—without page reloads—while keeping the existing Webflow card design.


---

## What visitors can do

Visitors can:
- Search blog posts by typing keywords
- Filter posts by **Type (Category)** or **Topic**
- Move through results using **Previous / Next**
- See a friendly message when nothing matches their search

All of this happens instantly in the browser.

---

## What the page needs

For the script to work, the page must include:

- One Webflow CMS blog card (used as the visual template)
- A results container
- A search input
- Category and topic dropdowns
- Previous / Next buttons
- A page number label

Once the page loads, the script removes the original CMS cards and takes over rendering the list.

---

## How the script works

### 1. Configuration (CONFIG)

This is the script’s control panel.

It defines:
- Where blog data comes from
- Which page elements are used for search, filters, and pagination
- How many posts appear per page
- Which parts of the card are title, date, topic, etc.
- How blog links are built

If the page layout or IDs change, this is usually the only place that needs updating.

---

### 2. Page State (Live Memory)

The script keeps track of what’s happening on the page at all times, including:
- Every blog post that was loaded
- The currently filtered list
- The active page number
- What the visitor typed into search
- The selected topic and category
- A saved copy of the blog card design

This lets the page update instantly as people interact with it.

---

### 3. Loading & Preparing the Data

When the page loads, the script:
- Downloads blogs, topics, and categories at the same time
- Matches internal IDs to readable names
- Sorts posts from newest to oldest
- Converts raw data into clean, display-ready posts

By the time anything is shown on screen, everything is already organized and ready to use.

---

### 4. Template Card System

The script looks for one existing Webflow CMS card and uses it as a blueprint.

From there it:
- Clones that card
- Removes the original CMS-rendered cards
- Uses the clone to render every post

This keeps the design consistent with Webflow while giving the script full control.

---

### 5. Rendering Posts

Whenever something changes (search, filter, or page):
- The results area is cleared
- The correct slice of posts is calculated
- New cards are inserted into the page
- The page number is updated
- Pagination buttons are enabled or disabled as needed

If there’s only one page of results, pagination hides automatically.

---

### 6. Search & Filtering

Visitors can:
- Search by typing
- Filter by category
- Filter by topic
- Combine search and filters together

Behind the scenes, the script cleans up text so matches are reliable and always jumps back to page one when filters change.

---

### 7. Pagination Controls

The pagination buttons:
- Move forward and backward through pages
- Disable themselves at the start or end
- Smooth-scroll back to the top when clicked
- Hide completely when pagination isn’t needed

---

### 8. Empty Results State

If no posts match the current search or filters:
- A friendly “no results” message is shown
- Pagination is disabled and hidden
- The message is accessible to screen readers

---

### 9. Category from URL Links

The page supports links that automatically apply a category filter, such as:

`?364dcac4_category_equal=Safety+and+Driver+Support`

When someone lands on the page with that link:
- The script reads the category from the URL
- Matches it to a real category
- Applies the filter automatically

This is useful for linking into pre-filtered blog views.

---

### 10. Startup & Safety

On page load, the script:
1. Loads and prepares all data
2. Hooks up search and pagination events
3. Applies any default filters
4. Renders the first page

If something goes wrong, errors are logged to the console without breaking the rest of the page.

