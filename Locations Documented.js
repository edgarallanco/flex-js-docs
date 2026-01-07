  (function () {
    "use strict";

    /**
     * ============================================================
     * CONFIGURATION
     * ============================================================
     */

    // API endpoint returning location data
    const LOCATIONS_ENDPOINT = "https://wchsearch.edgarallan.com/locations";

    // DOM selectors used by the script
    const LOCATION_FEED_SELECTOR = ".section_location-feed";
    const STATE_DROPDOWN_SELECTOR = "#State-Select";
    const SEARCH_INPUT_SELECTOR = "#Search";
    const STATE_TARGET_SELECTOR = "[data-state-target]";
    const LOADER_SELECTOR = ".location-feed_loader";

    /**
     * ============================================================
     * STATE
     * ============================================================
     */

    // Cached DOM references
    let locationFeed, stateDropdown, searchInput, loader;

    /**
     * Object keyed by state name.
     * Each entry contains:
     * - element: container that holds city entries
     * - stateSection: wrapper section for the state
     * - stateHeading: <h2> heading for the state
     * - cities: rendered city nodes for filtering
     */
    let stateContainers = {};

    // Prevent filtering before initial render completes
    let isInitialized = false;

    // Kick off initialization immediately
    init();

    /**
     * ============================================================
     * DROPDOWN POPULATION
     * ============================================================
     */

    /**
     * Populate the state dropdown based on available states.
     * Optionally restricts states to those present in a location list.
     */
    function populateStateDropdown(locations = null) {
      let stateDropdown = document.querySelector(STATE_DROPDOWN_SELECTOR);
      if (!stateDropdown) return;

      // Preserve current selection
      const currentValue = stateDropdown.value;

      // Start with all known states
      let states = Object.keys(stateContainers);

      // If locations are provided, only keep states that have cities
      if (Array.isArray(locations)) {
        const statesWithCities = new Set();
        locations.forEach(loc => {
          if (loc?.state) statesWithCities.add(loc.state);
        });
        states = states.filter(s => statesWithCities.has(s));
      }

      // Sort alphabetically
      states.sort((a, b) => a.localeCompare(b));

      // Detect and preserve an "All / Select" option if present
      const firstOption = stateDropdown.querySelector("option");
      const keepFirst =
        firstOption &&
        (firstOption.value === "" ||
          /all|select/i.test(firstOption.textContent || ""));

      stateDropdown.innerHTML = "";

      // Re-add default option
      if (keepFirst) {
        stateDropdown.appendChild(firstOption.cloneNode(true));
      } else {
        const opt = document.createElement("option");
        opt.value = "";
        opt.textContent = "Select state";
        stateDropdown.appendChild(opt);
      }

      // Add one option per state
      states.forEach(stateName => {
        const opt = document.createElement("option");
        opt.value = stateName;
        opt.textContent = stateName;
        stateDropdown.appendChild(opt);
      });

      // Restore selection if still valid
      if (currentValue && states.includes(currentValue)) {
        stateDropdown.value = currentValue;
      } else {
        stateDropdown.value = "";
      }
    }

    /**
     * ============================================================
     * INITIALIZATION
     * ============================================================
     */

    async function init() {
      // Cache DOM elements
      locationFeed = document.querySelector(LOCATION_FEED_SELECTOR);
      stateDropdown = document.querySelector(STATE_DROPDOWN_SELECTOR);
      searchInput = document.querySelector(SEARCH_INPUT_SELECTOR);
      loader = document.querySelector(LOADER_SELECTOR);

      // Hide the original Webflow CMS list (second dyn list)
      document.querySelectorAll(
        ".section_location-feed .w-dyn-list"
      )[1].style.display = "none";

      if (!locationFeed || !stateDropdown || !searchInput) {
        console.error("[Location Filter] Required elements not found");
        return;
      }

      /**
       * Build stateContainers from DOM.
       * Each [data-state-target] element represents a state bucket.
       */
      document.querySelectorAll(STATE_TARGET_SELECTOR).forEach(container => {
        const stateName = container.getAttribute("data-state-target");
        const stateSection = container.closest(".location-feed_state-item");

        stateContainers[stateName] = {
          element: container,
          stateSection,
          stateHeading: stateSection?.querySelector("h2"),
          cities: [],
        };
      });

      // Initial dropdown population
      populateStateDropdown();

      // Show loader, hide feed until data is ready
      if (loader) loader.style.display = "block";
      locationFeed.style.display = "none";

      // Wire up filters
      stateDropdown.addEventListener("change", handleFilterChange);
      searchInput.addEventListener("input", handleFilterChange);

      try {
        // Fetch + render data
        const locations = await fetchLocations();
        renderLocations(locations);
        isInitialized = true;

        // Support ?state=XYZ deep linking
        const params = new URLSearchParams(window.location.search);
        const stateParam = params.get("state");
        if (stateParam && stateContainers[stateParam]) {
          stateDropdown.value = stateParam;
        }

        // Apply initial filters
        handleFilterChange();
        console.log("[Location Filter] Ready");
      } catch (e) {
        console.error("[Location Filter] Failed to load locations", e);
        if (loader) loader.style.display = "none";
      }
    }

    /**
     * ============================================================
     * DATA FETCHING & NORMALIZATION
     * ============================================================
     */

    /**
     * Fetch locations from API and normalize shape.
     */
    async function fetchLocations() {
      const res = await fetch(LOCATIONS_ENDPOINT, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return normalizeLocations(await res.json());
    }

    /**
     * Normalize API responses into a flat array:
     * [{ state, city, slug }]
     */
    function normalizeLocations(data) {
      if (Array.isArray(data.locations)) return data.locations;
      if (Array.isArray(data)) return data;

      const out = [];
      Object.keys(data || {}).forEach(state => {
        (data[state] || []).forEach(city => {
          out.push({
            state,
            city: city.city || city.name,
            url: city.url || city.path,
          });
        });
      });
      return out;
    }

    /**
     * ============================================================
     * RENDERING
     * ============================================================
     */

    /**
     * Render cities into their respective state containers.
     */
    function renderLocations(locations) {
      // Reset existing content
      Object.values(stateContainers).forEach(c => {
        c.cities = [];
        c.element.innerHTML = "";
      });

      locations.forEach(loc => {
        const { state, city, slug } = loc;
        if (!stateContainers[state] || !city) return;

        const wrapper = document.createElement("div");
        wrapper.setAttribute("data-state-source", state);

        // Toggle between text vs link (currently disabled)
        const linkToPost = false;

        const hiddenDiv = document.createElement("div");
        hiddenDiv.className = `text-style-heading text-size-large ${
          linkToPost ? "w-condition-invisible" : ""
        }`;
        hiddenDiv.textContent = city;

        const link = document.createElement("a");
        link.className = `text-style-heading text-size-large text-style-link ${
          !linkToPost ? "w-condition-invisible" : ""
        }`;
        link.href = absolutizeUrl(slug);
        link.textContent = city;

        wrapper.appendChild(hiddenDiv);
        wrapper.appendChild(link);

        stateContainers[state].element.appendChild(wrapper);
        stateContainers[state].cities.push({
          wrapper,
          cityName: city,
        });
      });

      if (loader) loader.style.display = "none";
      locationFeed.style.display = "none";

      console.log("[Location Filter] Cities rendered from API");
    }

    /**
     * Ensure relative slugs become absolute /locations URLs.
     */
    function absolutizeUrl(url) {
      try {
        return new URL(`/locations/${url}`, location.origin).toString();
      } catch {
        return url || "#";
      }
    }

    /**
     * ============================================================
     * FILTERING
     * ============================================================
     */

    /**
     * Apply state + text filters to rendered locations.
     */
    function handleFilterChange() {
      const selectedState = stateDropdown.value;
      const searchTerm = searchInput.value.trim().toLowerCase();

      if (!isInitialized) return;

      // Hide feed if no filters applied
      if (!selectedState && !searchTerm) {
        locationFeed.style.display = "none";
        return;
      }

      locationFeed.style.display = "block";

      Object.keys(stateContainers).forEach(stateName => {
        const container = stateContainers[stateName];
        const stateMatch = !selectedState || stateName === selectedState;

        // Hide entire state section if it doesn't match
        if (!stateMatch) {
          container.stateSection.style.display = "none";
          return;
        }

        let hasVisible = false;

        // Filter individual cities
        container.cities.forEach(city => {
          const match = !searchTerm ||
            city.cityName.toLowerCase().includes(searchTerm) ||
            stateName.toLowerCase().includes(searchTerm);

          city.wrapper.style.display = match ? "" : "none";
          if (match) hasVisible = true;
        });

        // Show or hide state section based on visible cities
        container.stateSection.style.display = hasVisible ? "" : "none";
      });
    }
  })();
