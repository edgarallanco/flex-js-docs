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


---


## Location Filter Script

This script powers the **locations directory**.  
Instead of relying on Webflow’s built-in CMS filtering, it loads all location data from a centralized API and handles filtering entirely in the browser.

Once the page loads, the script hides the original Webflow CMS list and replaces it with a faster, more flexible experience that supports state filtering, search, and deep linking—without page reloads.

---

## What visitors can do

Visitors can:
- Select a **state** from a dropdown to narrow results
- **Search** for cities by name
- Combine state + search filters
- Link directly to a pre-filtered state using a URL parameter (future)

Results update instantly as they interact with the page.

---

## How the script works

### 1. Configuration

This section defines the script’s setup.

It includes:
- The API endpoint where locations are loaded from
- CSS selectors for the feed, dropdown, search input, and loader
- Attribute hooks used to group cities by state

If element IDs or class names change, this is usually the only place that needs updating.

---

### 2. Page State (Live Memory)

The script keeps an in-memory map of everything on the page, including:
- Each state and its container
- All cities rendered under each state
- Whether the data has finished loading
- Cached DOM elements for fast updates

This allows filtering to happen instantly without refetching data.

---

### 3. Loading & Normalizing Data

When the page loads, the script:
- Fetches all locations from the API
- Normalizes the response into a simple list of `{ state, city, slug }`
- Handles different API response shapes safely

This ensures the rest of the script always works with consistent data.

---

### 4. Rendering Locations

Once data is ready:
- Cities are grouped into their matching state sections
- City names are rendered as text (or links if enabled)
- Each city is stored internally for filtering
- The loader is hidden

At this point, nothing is filtered yet—everything is ready to display.

---

### 5. State Dropdown Setup

The state dropdown is populated dynamically based on:
- All available states found in the markup
- Only states that actually have cities (after data loads)

If a visitor reloads the page or uses a URL parameter, their state selection is preserved when possible.

---

### 6. Filtering Logic

Whenever the visitor:
- Changes the state dropdown, or
- Types into the search field

The script:
- Shows or hides entire state sections
- Shows or hides individual cities
- Matches against both city names and state names
- Hides the feed entirely when no filters are active

All filtering happens client-side and updates instantly.
