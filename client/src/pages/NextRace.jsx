import React, {useEffect, useRef, useState} from "react";
import socket from "../components/socket.jsx";
import "./nextRace.css";

const NextRace = () => {
    const [nextSession, setNextSession] = useState(null);
    const [currentSessionState, setCurrentSessionState] = useState(null);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [showButton, setShowButton] = useState(true);
    const [cursorVisible, setCursorVisible] = useState(true);
    const containerRef = useRef(null);
    let cursorTimeout = useRef(null);

    // **Find the next session**
    const findNextSession = (sessions) => {
        console.log(Date.now(), 'NextRace', 'now process updates');

        const nextSession = sessions.filter((session) => ["pending", "preparing"].includes(session.state))
            .sort((a, b) => b.id - a.id).pop();

        setCurrentSessionState(nextSession?.state || null)
        setNextSession(nextSession ? {
            ...nextSession,
            drivers: [...nextSession.drivers].sort((a, b) => a.id - b.id)
        } : null);
    };

    // **Fetch data on load**
    useEffect(() => {
        socket.emit("getSessions", 'NextRace', (response) => {
            console.log(Date.now(), 'NextRace', 'sent "getSessions" event and received callback');
            if (response.success) {
                findNextSession(response.sessions);
            } else {
                console.error("Error loading sessions:", response.error);
            }
        });

        socket.on("sessionsUpdated", findNextSession);

        return () => {
            socket.off("sessionsUpdated", findNextSession);
        };
    }, []);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullScreen(!!document.fullscreenElement);
            setShowButton(true);
            setCursorVisible(true);

            if (!document.fullscreenElement) {
                clearTimeout(cursorTimeout.current);
            }
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
        };
    }, []);


    const handleMouseMove = () => {
        setShowButton(true);
        setCursorVisible(true);
        clearTimeout(cursorTimeout.current);

        cursorTimeout.current = setTimeout(() => {
            setCursorVisible(false);
            setShowButton(false);
        }, 2000);
    };

    const toggleFullScreen = () => {
        const container = containerRef.current;

        if (!isFullScreen && container) {
            container.requestFullscreen().catch((err) => {
                console.error("Failed to enable fullscreen mode:", err.message);
            });
        } else {
            document.exitFullscreen().catch((err) => {
                console.error("Failed to exit fullscreen mode:", err.message);
            });
        }
    };

    const cursorStile = {
        cursor: !cursorVisible ? "none" : "default",
    }

    return (
        <div ref={containerRef} className="next-race-container" onMouseMove={handleMouseMove} style={cursorStile}>
            {!nextSession ? (
                <div className="no-race-message">
                    No upcoming races.
                </div>
            ) : (
                <>
                    {currentSessionState === "preparing" && (
                        <div className="paddock-message">
                            All drivers must proceed to the paddock.
                        </div>
                    )}

                    <div className="race-details">
                        <h2>Upcoming Race {nextSession.id ? `ID: ${nextSession.id}` : ""}</h2>
                        <table className="race-table">
                            <thead>
                            <tr>
                                <th>Driver</th>
                                <th>Car</th>
                            </tr>
                            </thead>
                            <tbody>
                            {nextSession.drivers.map((driver) => (
                                <tr key={driver.id}>
                                    <td>{driver.name}</td>
                                    <td>{driver.carNumber}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}

            {showButton && (
                <button className="fullscreen-btn" onClick={toggleFullScreen}>
                    {isFullScreen ? "Exit Fullscreen" : "Go Fullscreen"}
                </button>
            )}
        </div>
    );
};

export default NextRace;
