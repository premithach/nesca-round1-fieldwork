
# Fieldwork

Fieldwork is a web application containing two working prototypes developed for NESCA Global's Founding Engineer Round 1 assignment.

The application focuses on location-based business discovery and a unified content discovery experience using real-time data from external APIs.

## Live Demo

- Application: https://nesca-round1-fieldwork.onrender.com/
- Nearby Marketplace: https://nesca-round1-fieldwork.onrender.com/marketplace
- Topic Discovery Feed: https://nesca-round1-fieldwork.onrender.com/feed

The application is deployed on Render's free plan. The initial request may take longer if the service has been inactive.

## Prototype 1: Nearby Marketplace

Helps users discover businesses and services around a selected location.

### Features

- Location autocomplete with real-time suggestions.
- Current location detection using browser geolocation.
- Keyword-based business search.
- Quick category selection for pharmacies, cafés, restaurants, groceries and gyms.
- Radius selection from 1 km to 25 km.
- Custom radius input supporting distances from 0.5 km to 25 km.
- Results sorted by distance.
- Business name, category, address and distance.
- Opening hours when available.
- Google Maps integration using business name and address.
- Direct directions to the selected business.
- Coordinate-based map fallback when business details are unavailable.

## Prototype 2: Topic Discovery Feed

Provides a unified feed of recent articles and discussions from multiple platforms based on user-selected keywords or tags.

### Features

- Keyword and tag-based search.
- Integration with Hacker News and DEV Community.
- Unified content from multiple sources.
- Posts sorted by publication date.
- Content filtered to the last 30 days.
- Source identification for each post.
- Author information and publication date.
- Direct links to original content.
- Partial failure handling when one data source is unavailable.

## User Experience

- Clean and responsive interface.
- Consistent input fields and button sizes.
- Empty search fields by default.
- Inline form validation.
- Card-shaped skeleton loaders.
- Loading, empty and error states.
- Debounced search and location autocomplete.
- Request cancellation to prevent stale search results.
- Progressive result loading.
- Keyboard-accessible location suggestions.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js |
| API Architecture | REST APIs |
| Location Services | Geoapify |
| Fallback Location Services | OpenStreetMap, Overpass API, Open-Meteo |
| Content Sources | Hacker News (Algolia), DEV Community API |
| Map Navigation | Google Maps URLs |
| Testing | Node.js Test Runner |
| Deployment | Render |
| Version Control | Git and GitHub |

## Project Structure

```text
nesca-round1-fieldwork/
├── index.html
├── app.js
├── style.css
├── core.mjs
├── worker.mjs
├── build.mjs
├── dev.mjs
├── core.test.mjs
├── test.mjs
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or later
- Git
- Geoapify API key

### Installation

Clone the repository:

```bash
git clone https://github.com/premithach/nesca-round1-fieldwork.git
cd nesca-round1-fieldwork
```

Create a `.env` file using `.env.example` as a reference.

```env
GEOAPIFY_API_KEY=your_api_key
```

Start the application:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

No additional npm dependencies are required.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/geocode | Returns location suggestions |
| GET | /api/places | Returns nearby businesses |
| GET | /api/feed | Returns recent content |
| GET | /api/health | Checks application health |

## Performance and Reliability

- Debouncing reduces unnecessary API requests.
- Request cancellation prevents outdated responses from updating the interface.
- Server-side caching reduces repeated external API calls.
- Request deduplication avoids duplicate upstream requests.
- API timeouts handle slow or unavailable providers.
- Input validation is implemented on both frontend and backend.
- API keys are stored in server-side environment variables.

## Testing

Run the automated tests:

```bash
npm test
```

Testing covers:

- Location autocomplete.
- Coordinate validation.
- Radius validation and custom distances.
- Distance calculation.
- Business filtering and sorting.
- API response normalization.
- Content deduplication.
- Map and directions URL generation.
- API error handling.
- Application routes and health checks.

Test results: 30 out of 30 automated tests passed.

The deployed application was also manually verified using live location searches, custom radius searches, content discovery and Google Maps navigation.

## Deployment

The application is deployed on Render and connected to the GitHub main branch.

- Runtime: Node.js
- Build command: `npm test`
- Start command: `node dev.mjs`
- Automatic deployment on GitHub updates

## Limitations

- Business information depends on the accuracy and coverage of external data providers.
- Displayed distances represent straight-line distance rather than actual travel distance.
- Google Maps listing matches depend on available business information.
- Content availability depends on external platform APIs.
- Render's free hosting plan may introduce cold-start delays.

## Future Improvements

- Interactive map view with multiple business markers.
- Travel distance and estimated travel time.
- Advanced business filters.
- Saved businesses and search history.
- Additional content discovery platforms.
- Personalized topic recommendations.

## Author

Premitha Chennupati

GitHub: https://github.com/premithach

LinkedIn: https://www.linkedin.com/in/premitha/
