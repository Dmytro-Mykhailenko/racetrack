# Racetrack Info-Screens

The **Racetrack Info-Screens** system provides real-time updates and interfaces for managing races and informing guests at the Beachside Racetrack. The system automates tasks like race setup, lap tracking, and displaying race updates for spectators, reducing the reliance on staff.

## Core Functionality

- **Real-time communication**: Powered by Socket.IO for instant updates
- **Data persistence**: The project uses orm Sequelize to work with the database. The project uses a remote postgres database server, the connection to it is configured in the .env file. If desired, you can configure a local database and register the connection to it in this file using the DATABASE_URL environment variable.
- **Role-specific interfaces**: Tailored for employees (e.g., Safety Officials) and guests (e.g., Race Drivers)
- **Public displays**: Show race progress, lap times, and safety statuses
- **Simplified race management**: Configure and control races with intuitive tools
- **Receptionist functionalities**: Add and remove races, add drivers, assign drivers to cars, and edit driver names
- **Safety Official functionalities**: Assign races and set statuses and flags for races
- **Lap-Line Observer functionalities**: Track when each racer completes a lap
- **Leaderboard functionalities**: Record lap times and display standings based on the fastest lap
- **Driver results**: At the end of the timer, drivers see their results for each lap
- **Employee access**: Safety Officials, Receptionists, and Lap-Line Observers are employees and have their own passwords to access the interface
- **Next Race display**: Highlights the next race, showing drivers' names, their assigned cars, and instructions to proceed to the paddock

## How to Start Using the App

To set up and run the Racetrack Info-Screens project:

1. Clone the repository:

   ```bash
   git clone https://github.com/Dmytro-Mykhailenko/racetrack.git
   ```

2. Install dependencies:

   ```bash
   # Install server dependencies
   npm install
  
   # Install client dependencies
   npm run client:install
   ```

3. Set the required environment variables for access keys (you cannot start project without these variables):

   ```bash
   # Linux example
   export receptionist_key=8ded6076
   export observer_key=662e0f6c
   export safety_key=a2d393bc
   ```
   ```bash
   # Windows Power Shell example
    $env:RECEPTIONIST_KEY = "8ded6076"
    $env:OBSERVER_KEY = "662e0f6c"
    $env:SAFETY_KEY = "a2d393bc"
   ```

 Or you can add these environment variables to the .env file.

4.  ### Start the app:

   The project consists of 2 parts: the server part Node and the client part React. You can run these parts in different terminals using commands:

To start the Node server:
```shell
npm run server
```

To run the React development server
```shell
npm run client
```

To set up a special developer mode and use the 1 min. timer, run the following command. This will start both servers and set the timer to 1 min.
   - Development mode (1-minute timer for testing):

     ```bash
     npm run dev
     ```

Or you can build the client project and run just the Node server, which will serve the client-side React application files:
   - Production mode (10-minute timer for races):
     To run in this mode, you need to build the client React project. To do this run the command:
   
```shell
npm run client:build
```

and then:

```bash
npm start
```

## Interfaces

| Interface        | Role              | Route               |
| ---------------- | ----------------- | ------------------- |
| Front Desk       | Receptionist      | `/front-desk`       |
| Race Control     | Safety Official   | `/race-control`     |
| Lap-Line Tracker | Lap-Line Observer | `/lap-line-tracker` |
| Leader Board     | Guest             | `/leader-board`     |
| Next Race        | Race Driver       | `/next-race`        |
| Race Countdown   | Race Driver       | `/race-countdown`   |
| Race Flags       | Race Driver       | `/race-flags`       |

## Security Features

- **Role-Based Access**:
  - Admin access keys protect sensitive interfaces
  - Each interface requires its specific access key to unlock

- **Environment Variables**:
  - Access keys must be set as environment variables before starting the server

- **Incorrect Key Handling**:
  - Invalid key attempts are delayed by 500ms and prompt an error message

## Device Access Instructions via ngrok 
(to access the Racetrack application from other networks)

[What is Ngrok](https://ngrok.com/docs/what-is-ngrok/)

This guide explains how to access the application using ngrok. If you prefer not to install anything, please contact one of the group members to request an access link. Otherwise, follow the steps below to set up your own access using ngrok.

### 1. Register on ngrok

1. Visit [ngrok's website](https://ngrok.com) and create an account
2. In your account dashboard, retrieve your authtoken

### 2. Install ngrok on Your Computer

**Note:** ngrok is installed on your local machine, not within the project.

- **Mac:**  
  Open Terminal and run:
  ```bash
  brew install ngrok
  ```

- **Windows:**  
  Open Command Prompt (or PowerShell) and run:
  ```bash
  choco install ngrok
  ```
  or Download a standalone executable on [ngrok's website](https://ngrok.com)

- **Linux:**  
  Open your terminal and run:
  ```bash
  curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc \
  | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null \
  && echo "deb https://ngrok-agent.s3.amazonaws.com buster main" \
  | sudo tee /etc/apt/sources.list.d/ngrok.list \
  && sudo apt update \
  && sudo apt install ngrok
  ```

### 3. Configure ngrok

#### Add Your Authtoken
Open your terminal and run:
```bash
ngrok config add-authtoken <your_token>
```

### 4. Start ngrok

Make sure the client React project is built and your Node server is running and serving the React application. Then open a new terminal window and run:
```bash
ngrok http http://localhost:3000
```

If you encounter any issues or need further assistance, please reach out to us. 😊