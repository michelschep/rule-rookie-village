# Rule Rookie Village

A village traffic simulation in one HTML page. A delivery van is driven by a small neural network that has to learn the traffic rules from fines, collisions and damage (neuroevolution).

- Roundabouts, traffic lights (sometimes broken), priority rules, zebra crossings, cycle paths, a motorway ring with red crosses, emergency vehicles
- The van gets delivery addresses, parks to hand over the parcel and drives on
- The network controls gas, brake and motorway lane; route, steering and parking are automatic
- Two brain modes: facts only, or facts with hints

## Run
Open `index.html` in a browser. The trained brain is kept in the browser's local storage.

## Develop
```
python3 build.py             # src/ -> index.html
node test/connectivity.js    # road and walk network checks
node test/delivery.js        # train briefly and check deliveries
```
