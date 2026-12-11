# DiscTrack


[My Notes](notes.md)

This application is a web-based ultimate frisbee game tracker that allows players to create games, join games, keep track of scores and game statistics, and view game information in real time. Players can record points, turnovers, assists, goals, and other statistics during a game, while connected users automatically see updates as they happen. Users can also save their game history and view their personal statistics over time.

<!-- > [!NOTE]
> This is a template for your startup application. You must modify this `README.md` file for each phase of your development. You only need to fill in the section for each deliverable when that deliverable is submitted in Canvas. Without completing the section for a deliverable, the TA will not know what to look for when grading your submission. Feel free to add additional information to each deliverable description, but make sure you at least have the list of rubric items and a description of what you did for each item.

> [!NOTE]
> If you are not familiar with Markdown then you should review the [documentation](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) before continuing. -->

### Elevator pitch

DiscTrack is a real-time web application designed to make keeping track of ultimate frisbee games easier and more engaging. Players can create or join a game, track the score and individual statistics, and watch updates happen instantly for everyone connected to the game. Instead of relying on a notebook, scoreboard, or one person trying to remember every play, the app puts the game’s score and statistics in one place while building a history of each player’s performance.


### Design

![Design image](initial_design.png)

<!-- Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.

```mermaid
sequenceDiagram
    actor You
    actor Website
    You->>Website: Replace this with your design
``` -->

### Key features

- Login/Logout
- Real-Time Game Tracking
- Player Statistics & Game History
- Team & Game Rooms
- View Previous Games

### Technologies

I am going to use the required technologies in the following ways.

- **HTML** - Game/field structure
- **CSS** - Frisbee field, scoreboard, animations
- **React** - Game screen, player list, stats, login
- **Service** - Create game, join game, add point, record turnover, retrieve stats. Third party call to Open-Meteo Weather API for weather conditions. https://open-meteo.com
- **DB/Login** - Users, teams, players, games, scores, statistics
- **WebSocket** - Every time somebody records a point/turnover, everyone watching the game gets the update

## 🚀 Specification Deliverable

<!-- > [!NOTE]
> Fill in this sections as the submission artifact for this deliverable. You can refer to this [example](https://github.com/webprogramming260/startup-example/blob/main/README.md) for inspiration.

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed. -->

- [x] I completed the prerequisites for this deliverable (Git commit requirement)
- [x] Proper use of Markdown
- [x] A concise and compelling elevator pitch
- [x] Description of key features
- [x] Description of how you will use each technology including your 3rd party API and use of WebSocket
- [x] One or more rough sketches of your application. Images must be embedded in this file using Markdown image references.

## 🚀 AWS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] **Rented EC2 server** - Rented server.
- [x] **Leased domain name** - Obtained domain name.
- [x] **Server accessible** from my domain: [https://frisbeegamecast.click](https://frisbeegamecast.click) - Server deployed.

## 🚀 HTML deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **HTML pages** - Four different pages. One for each view. index.html, gamecast.html, stats.html, and about.html
- [x] **Proper HTML element usage** - I used main, header, footer, span, div, a, table, and many more.
- [x] **Links** - Links between pages.
- [x] **Text** - About page has some text.
- [x] **3rd party API placeholder** - Gamecast page has a placeholer for weather API.
- [x] **Images** - Image is displayed on the about page.
- [x] **Login placeholder** - Placeholder for auth on the login page.
- [x] **DB data placeholder** - Player stats displayed on stats page.
- [x] **WebSocket placeholder** - Live game updates are displayed on gamecast page.

 ## 🚀 CSS deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Visually appealing colors and layout. No overflowing elements.** - Shared color palette, backgrounds, borders, spacing.
- [x] **Use of a CSS framework** - Bootstrap.
- [x] **All visual elements styled using CSS** - Navigation, scoreboard, field, buttons, tables, and forms.
- [x] **Responsive to window resizing using flexbox and/or grid display** - Flexbox, Bootstrap grid, and @media queries.
- [x] **Use of a imported font** - Inter from Google Fonts.
- [x] **Use of different types of selectors including element, class, ID, and pseudo selectors** - Element selectors, class selectors, ID selectors, and pseudo-selectors such as :hover.

## 🚀 React part 1: Routing deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Bundled using Vite** - I installed Vite and configured my project to run as a React application. I use npm run dev to start the development server, and Vite handles my JSX and CSS files.
- [x] **Components** - I converted my original HTML pages into React components. I created separate components for Login, Gamecast, Stats, and About, each with its own CSS file. The main App component handles the shared header, navigation, and footer.
- [x] **Router** - I used React Router to connect all my components. I set up routes for Login, Gamecast, Stats, and About and used NavLink for the navigation bar. This allows users to switch between pages without reloading the website.

## 🚀 React part 2: Reactivity deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **All functionality implemented or mocked out** - Implemented interactive game creation, team scoring, possession tracking, player rosters, goals, assists, turnovers, saved game history, and searchable player statistics. Added mock authentication using localStorage, simulated weather data using asynchronous JavaScript, and real-time Gamecast notifications using setInterval. Implemented mock game rooms with generated room codes, joining functionality, and a read-only spectator view. All functionality requiring backend services, including authentication, weather APIs, database persistence, and cross-device WebSocket communication, is currently mocked.
- [x] **Hooks** - Used useState to manage game data, user sessions, forms, player statistics, filters, and simulated messages. Used useEffect for localStorage persistence, weather requests, event listeners, and interval cleanup. Also implemented useMemo for filtering and sorting data, useCallback for simulated message functions, useRef for message IDs, and React props for communication between components.

## 🚀 Service deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Node.js/Express HTTP service** - I created a Node.js backend using Express that runs on port 4000. I organized the backend into separate modules for authentication, game storage, and game rooms.
- [x] **Static middleware for frontend** - I used Express static middleware to serve the bundled React frontend from the public directory. The backend also supports React Router navigation when accessing pages directly.
- [x] **Calls to third party endpoints** - I integrated the Open-Meteo weather and geocoding APIs to display actual temperature, weather conditions, wind speed, wind direction, wind gusts, and precipitation probability based on the game's location.
- [x] **Backend service endpoints** - I implemented endpoints for user registration, login, logout, session verification, saving and retrieving game data, creating game rooms, and retrieving spectator scoreboards.
- [x] **Frontend calls service endpoints** - I used fetch to connect the React frontend to the Express backend. Authentication, Gamecast, Stats, game history, and multiplayer rooms now retrieve and update data through HTTP requests. I also implemented HTTP polling to automatically refresh spectator scoreboards.
- [x] **Supports registration, login, logout, and restricted endpoint** - I implemented account creation and password-based login using unique authentication tokens stored in HTTP-only cookies. Authentication middleware protects game and room endpoints and prevents unauthorized users from accessing private game data.
- [x] **Uses BCrypt to hash passwords** - I used bcryptjs to hash passwords before storing them on the backend and to verify passwords during login. Plaintext passwords are not stored.

## 🚀 DB deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Stores data in MongoDB** - I connected my Express backend to MongoDB Atlas and replaced temporary server-side storage with persistent database collections. Current games, game history, scores, player statistics, play-by-play updates, and multiplayer rooms are stored in MongoDB and retrieved through backend service endpoints.
- [x] **Stores credentials in MongoDB** - I implemented persistent user authentication by storing user accounts, BCrypt password hashes, and expiring authentication tokens in MongoDB. Registration, login, logout, and authentication middleware use the database to verify user credentials and restrict access to private application data.

## 🚀 WebSocket deliverable

For this deliverable I did the following. I checked the box `[x]` and added a description for things I completed.

- [x] I completed the prerequisites for this deliverable (Simon deployed, GitHub link, Git commits)
- [x] **Backend listens for WebSocket connection** - I implemented a WebSocket server using the ws package and attached it to my existing Express HTTP server. The backend authenticates connections and manages game room subscriptions.
- [ ] **Frontend makes WebSocket connection** - I did not complete this part of the deliverable.
- [ ] **Data sent over WebSocket connection** - I did not complete this part of the deliverable.
- [ ] **WebSocket data displayed** - I did not complete this part of the deliverable.
- [ ] **Application is fully functional** - I did not complete this part of the deliverable.
