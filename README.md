# Caltrain in 3D

A 3D map of the Caltrain line from San Francisco to Gilroy. Stand on a platform and watch trains arrive, ride up front, or zoom out to the whole Bay Area.

**[Open it: whereismycaltrain.com](https://whereismycaltrain.com)**

[![Watch the trailer, one minute with sound](docs/trailer.jpg)](https://whereismycaltrain.com/docs/trailer.mp4)

*Click the picture for the trailer: one minute, with sound.*

Trains use live positions and predicted times from 511.org when they are available, and the published timetable otherwise. A train's own GPS position is compared with the timetable, so a late or stopped train shows up even while its prediction still says on time. This is an unofficial project and is not run by or connected to Caltrain.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

After cloning, turn on the check that keeps keys out of commits: `git config core.hooksPath .githooks`

## Live trains

GitHub Pages can't hold a secret, so `api/trains.mjs` is a small Vercel function that keeps the 511.org key and returns only train positions and times.

1. Import this repository in Vercel with the default settings.
2. Add an environment variable `TOKEN_511` with a key from [511.org](https://511.org/open-data/token), then redeploy.
3. Put the function's address in the `live-feed` meta tag in `index.html`.

The key never goes in this repository.

## Data and credits

- Live positions and predictions: data provided by [511.org](https://511.org).

- Timetable: Caltrain GTFS, published by Trillium. This copy ends January 31, 2027.
- Tracks, platforms and buildings: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). `paths.json`, `stations.json`, `crossings.json` and `pk/` contain data derived from it.
- Wide imagery: [Sentinel-2 cloudless](https://s2maps.eu) by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0, sea recoloured.
- Close-up aerial photos: U.S. Geological Survey and USDA NAIP, colour-matched.
- Heights: Mapzen terrain tiles.
- People: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars and motions, MIT licence (`people/LICENSE`). Vests recoloured.
- The electric train was modelled and painted from measurements of [a line-scan photo by Daniel Lu](https://commons.wikimedia.org/wiki/File:Caltrain_Stadler_KISS_EMU_line_scan_photo_dllu.jpg) (CC BY-SA 4.0) and Stadler's published dimensions; no photo is included.
- Stations were modelled by eye from photos on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Caltrain_stations); no photo is included. California Avenue and San Antonio have no reference photos and use generic details.
- 3D: [Three.js](https://threejs.org).

Building fronts, many building heights, station furniture and trees are approximations.
