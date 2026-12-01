import React, {useEffect, useState} from "react";
import socket from "../components/socket.jsx";
import "./LapLineTracker.css";

const LapLineTracker = () => {
    const [activeSession, setActiveSession] = useState(null);
    const [showMenu, setShowMenu] = useState(true);

    useEffect(() => {
        socket.emit("getSessions", "LapLineTracker", (response) => {
            if (response.success) {
                const session = response.sessions.find((s) => s.state === "active");
                setActiveSession(session || null);
            }
        });

        const handleSessionsUpdated = (sessions) => {
            const session = sessions.find((s) => s.state === "active");
            setActiveSession(session || null);
        };

        socket.on("sessionsUpdated", handleSessionsUpdated);
        return () => socket.off("sessionsUpdated", handleSessionsUpdated);
    }, []);

    const handleLapTime = (carNumber) => {
        if (!activeSession) return;

        const now = Date.now();
        const updatedDrivers = activeSession.drivers.map(driver => {
            if (driver.carNumber === carNumber) {
                const lapTime = now - (driver.lastLapTimestamp || now);
                return {
                    ...driver,
                    lapCount: (driver.lapCount || 0) + 1,
                    lastLapTime: lapTime,
                    lastLapTimestamp: now,
                    fastestLapTime: driver.fastestLapTime ? Math.min(driver.fastestLapTime, lapTime) : lapTime,
                };
            }
            return driver;
        });

        const updatedSession = {...activeSession, drivers: updatedDrivers};

        setActiveSession(updatedSession);
        socket.emit("saveSession", 'LapLineTracker', updatedSession, (response) => {
            console.log(Date.now(), 'LapLineTracker', 'sent "saveSession" and received callback')
            if (response.success) {
                setActiveSession(response.session);
            } else {
                alert(`Error saving session: ${response.error}`);
            }
        });
    };

    const toggleMenu = (visible) => {
        const lapContainer = document.querySelector(".lap-container");
        lapContainer.style.top = visible ? "" : "0";
        lapContainer.style.zIndex = visible ? "" : "10000";
    };

    useEffect(() => {
        if (activeSession && activeSession.status !== "finish") {
            setShowMenu(false);
            toggleMenu(false);
        } else {
            setShowMenu(true);
            toggleMenu(true);
        }
    }, [activeSession]);

    const handleMouseMove = (e) => {
        if (e.clientY < 50 || e.touches?.[0]?.clientY < 50) {
            setShowMenu(true);
            toggleMenu(true);
        }
    };

    const handleMouseEnter = () => {
            if (activeSession && activeSession.status !== "finish") {
                setShowMenu(false);
                toggleMenu(false);
            }
    }

    if (!activeSession) return <div className="lap-container">No active session.</div>;

    return (
        <div className="lap-container" onMouseMove={handleMouseMove} onTouchStart={handleMouseMove}
             onMouseEnter={handleMouseEnter}>
            <div className="session-data">
                Session ID: {activeSession.id} | {activeSession.state} | {activeSession.status}
            </div>

            {activeSession.status === "finish" ? (
                <div className="race-finished">The race has finished.</div>
            ) : (
                <div className={`grid ${showMenu ? "" : "full-screen"}`}>
                    {activeSession.drivers.map((driver) => (
                        <button key={driver.carNumber} className="car-btn"
                                onClick={() => handleLapTime(driver.carNumber)}>
                            {driver.carNumber}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LapLineTracker;