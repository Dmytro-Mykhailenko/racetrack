import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import './App.css';

import Login from './pages/Login';
import RaceFlags from "./pages/RaceFlags";
import LeaderBoard from "./pages/LeaderBoard";
import RaceCountdown from './pages/RaceCountdown';
import NextRace from "./pages/NextRace";
import FrontDesk from './pages/FrontDesk';
import RaceControl from './pages/RaceControl';
import LapLineTracker from './pages/LapLineTracker';
import ProtectedRoute from './components/ProtectedRoute';

const menuItems = [
    { path: "/login", label: "Login" },
    { path: "/front-desk", label: "Front Desk" },
    { path: "/race-control", label: "Race Control" },
    { path: "/lap-line-tracker", label: "Lap Line Tracker" },
    { path: "/leader-board", label: "Leader Board" },
    { path: "/next-race", label: "Next Race" },
    { path: "/race-countdown", label: "Race Countdown" },
    { path: "/race-flags", label: "Race Flags" }
];

const App = () => {
    return (
        <Router>
            <AppContent />
        </Router>
    );
};

const AppContent = () => {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();

    const currentInterface = menuItems.find(item => item.path === location.pathname)?.label || "Race Track App";

    return (
        <div className="container">
            <header className="header">
                <span className="current-interface">{currentInterface}</span>
                <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
                    ☰
                </button>
            </header>

            <nav className={`nav ${menuOpen ? 'open' : ''}`}>
                {menuItems.map(item => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => isActive ? "active-link" : "link"}
                        onClick={() => setMenuOpen(false)}
                    >
                        {item.label}
                    </NavLink>
                ))}
            </nav>

            <main className="main">
                <Routes>
                    <Route path="/" element={<h1 className={"welcome"}>Welcome to the Race Track Application</h1>} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/race-flags" element={<RaceFlags />} />
                    <Route path="/leader-board" element={<LeaderBoard />} />
                    <Route path="/race-countdown" element={<RaceCountdown />} />
                    <Route path="/next-race" element={<NextRace />} />

                    <Route path="/front-desk" element={
                        <ProtectedRoute allowedRoles="Receptionist">
                            <FrontDesk />
                        </ProtectedRoute>
                    }/>
                    <Route path="/race-control" element={
                        <ProtectedRoute allowedRoles="Safety_Official">
                            <RaceControl />
                        </ProtectedRoute>
                    }/>
                    <Route path="/lap-line-tracker" element={
                        <ProtectedRoute allowedRoles="Lap_line_Observer">
                            <LapLineTracker />
                        </ProtectedRoute>
                    }/>
                    <Route path="*" element={<h1>404 - Page Not Found</h1>} />
                </Routes>
            </main>
        </div>
    );
};

export default App;
