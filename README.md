# NaturAtlasen

[Visit the live site](https://kristofferlarsson5.github.io/NaturAtlasen/)

## 1. About NaturAtlasen

NaturAtlasen is an interactive web application for exploring biodiversity and nature observations in Mariehamn, Åland. Choose between Nabben, Tullarns ängar, and Badhusparken to view observations from FinBIF within a geographic radius around a preliminary search point.

## 2. Project purpose

The goal of this project is to make it easy to see which species and organism groups have been observed near Mariehamn, which taxa are most common, and how observations are distributed over time. The aim is to provide an accessible exploration portal, not an administrative data system.

## 3. Features

- Choose between search radii of 250 m and 500 m.
- Choose between Nabben, Tullarns ängar, and Badhusparken.
- View the selected search radius as a circle on the map, with its radius and diameter shown.
- Display pre-generated FinBIF data from static JSON files.
- Load data automatically when an area or search radius is selected.
- Show when each dataset was last updated.
- Filter observations geographically using the Haversine formula, keeping only those within the selected radius.
- View summary statistics for the number of observations, unique taxa, organism groups, and observation years.
- View a bar chart of observations by organism group.
- View a chronological bar chart of observations by year.
- Browse the 15 most common species, with locally stored photographs and image credits.
- See a clear error message if a static data file cannot be loaded.

## 4. Technologies

- React
- TypeScript
- Vite
- CSS
- FinBIF OpenAPI

## 5. Data sources

The project uses publicly available observations from FinBIF, retrieved from the following collection:

- https://ogcapi.laji.fi/collections/ahvenanmaa_points/items

The `ahvenanmaa_points` collection provides the Åland observation data used in the application's visualizations and statistics.

Species photographs are stored in `public/images/species`. Each image's author, source, and license are recorded in `src/data/speciesPhotos.ts` and linked from the species list.

## 6. Installation

Install the dependencies:

```bash
npm install
```

## 7. Run the project locally

Start the development server:

```bash
npm run dev
```

Vite will run the app locally, usually at:

```text
http://localhost:5173/
```

## 8. Project structure

```text
src/
  components/
    Header.tsx
    StatCard.tsx
    GroupChart.tsx
    YearChart.tsx
    TopTaxa.tsx
  data/
    locations.ts
    speciesPhotos.ts
  services/
    finbif.ts
  types/
    observation.ts
  utils/
    distance.ts
    statistics.ts
  App.tsx
  main.tsx
  index.css
  App.css
config/
  areas.json
public/
  data/
  images/
    species/
scripts/
  update-static-data.mjs
.github/
  workflows/
    pages.yml
```

## 9. Static data and GitHub Pages

The browser reads pre-generated JSON files from `public/data`. It does not call FinBIF directly and does not need a server or database at runtime. The data update script retrieves the selected areas and radii from FinBIF and writes the files with an update timestamp.

The GitHub Actions workflow deploys the site when changes are pushed to `main`. It also refreshes FinBIF data weekly and can be run manually from the repository's **Actions** tab.

To enable hosting, open **Settings → Pages** in the GitHub repository and set the publishing source to **GitHub Actions**. The site will then be available at:

```text
https://kristofferlarsson5.github.io/NaturAtlasen/
```

To refresh the datasets manually, open **Actions → Deploy GitHub Pages → Run workflow**. This updates the JSON files in the repository and publishes the refreshed site.

To refresh data locally, run:

```bash
npm run update-data
```

## 10. Geographic filtering

The app currently supports three preliminary search points:

- Tullarns ängar: latitude 60.09512, longitude 19.94753
- Nabben: latitude 60.1137829, longitude 19.9472856
- Badhusparken: latitude 60.0987919, longitude 19.9267776

These coordinates are preliminary search points and should not be considered official boundaries for either area. The update script fetches observations from FinBIF within a geographic bounding box around each selected point. The app then filters them in TypeScript using the Haversine formula, so only observations within the selected radius are included in the statistics.

## 11. Data quality and limitations

- The data comes from publicly available observations in FinBIF.
- Some observations may have approximate or obscured coordinates.
- Location information for sensitive species may be restricted or hidden.
- Observations represent records, not necessarily counts of individual organisms.
- Some fields may be missing or null.
- The app handles missing values without crashing.

## 12. Licensing and attribution

- The data source is FinBIF and its publicly available observations.
- Species photographs are from Wikimedia Commons; each is credited with its source and license in the app, and marked when cropped for display.
- Applicable licenses and terms of use may vary between datasets, images, and metadata.
- Check the linked license before reusing any photograph.
- This application displays data retrieved from the API. It does not require users to log in or expose secret keys.

## 13. Known issues

- Some observation records may have missing or incomplete names and coordinates.
- FinBIF may return few or no results for a very small bounding box.
- The app is intentionally simple and relies on geospatial data from the API rather than a full-featured mapping library.

## 14. Planned features

- Add a nature journal for users.
- Provide more detailed taxonomic information and filters.

## 15. Troubleshooting

### Problem: GitHub Pages does not show the site

Check that **Settings → Pages** is set to **GitHub Actions**, and that the latest workflow run in the **Actions** tab completed successfully.

### Problem: No observations are displayed

- Check that the selected radius is correct.
- Check whether there are observations near the selected area.
- Check that the corresponding JSON file exists under `public/data`.

### Problem: TypeScript build errors

Run:

```bash
npm run build
```

If errors occur, check that the type definitions and import paths are correct.

## Build the project

```bash
npm run build
```

This runs the TypeScript checks and builds a production version of the app.

## Note about statistics

The app's statistics refer to observations within the selected radius, not automatically to the number of individual organisms. An observation may represent an event or a finding, but it does not always indicate an exact count of living individuals.
