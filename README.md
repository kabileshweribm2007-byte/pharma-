# Lifeline Health - Local Setup Guide

This is a full-stack application with an Express backend and a Vite frontend. To run it locally, follow these steps:

## Prerequisites
- **Node.js**: Ensure you have Node.js (v18 or higher) installed on your computer.

## Installation

1. **Download and Extract**: Extract the downloaded ZIP file to a folder on your computer.
2. **Open Terminal**: Open a terminal or command prompt in that folder.
3. **Install Dependencies**: Run the following command to install all necessary packages:
   ```bash
   npm install
   ```

## Running the Application

### Development Mode
To run the app in development mode (with live updates):
```bash
npm run dev
```
The application will be available at `http://localhost:3000`.

### Production Mode
To build and run the app as it would appear in production:
1. **Build the frontend**:
   ```bash
   npm run build
   ```
2. **Start the server**:
   ```bash
   NODE_ENV=production npm start
   ```
   *(Note: On Windows, use `set NODE_ENV=production && npm start`)*

## Troubleshooting
- **Database Errors**: The app uses SQLite. A file named `lifeline.db` will be created automatically in the root directory.
- **Port 3000**: Ensure no other application is using port 3000.
- **Node Version**: If you encounter errors during `npm install`, try updating Node.js to the latest LTS version.
