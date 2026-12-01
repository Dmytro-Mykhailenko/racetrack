import React, { useEffect, useRef, useState } from "react";
import socket from "../components/socket.jsx";
import "./RaceFlags.css";

const getBackgroundClass = (status) => {
    switch (status) {
        case "pending": return "pending";
        case "safe": return "safe";
        case "hazard": return "hazard";
        case "danger": return "danger";
        case "finish": return "finish";
        default: return "pending";
    }
};

const RaceFlags = () => {
    const [status, setStatus] = useState(null);
    const [sessionId, setSessionId] = useState(null);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [showButton, setShowButton] = useState(true);
    const [cursorVisible, setCursorVisible] = useState(true);
    const containerRef = useRef(null);
    let cursorTimeout = useRef(null);

    useEffect(() => {
        socket.emit("getSessions", "RaceFlags", (response) => {
            if (response.success) {
                const activeSession = response.sessions.find((session) => session.state === "active");
                if (activeSession) {
                    setStatus(activeSession.status);
                    setSessionId(activeSession.id);
                }
            } else {
                console.error("Error fetching sessions:", response.error);
            }
        });

        const handleSessionsUpdated = (sessions) => {
            const activeSession = sessions.find((session) => session.state === "active");
            if (activeSession) {
                setStatus(activeSession.status);
                setSessionId(activeSession.id);
            } else {
                setStatus(null);
                setSessionId(null);
            }
        };

        socket.on("sessionsUpdated", handleSessionsUpdated);
        return () => socket.off("sessionsUpdated", handleSessionsUpdated);
    }, []);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullScreen(!!document.fullscreenElement);
            setShowButton(true);
            setCursorVisible(true);
            if (!document.fullscreenElement) clearTimeout(cursorTimeout.current);
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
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
            container.requestFullscreen().catch((err) => console.error("Fullscreen error:", err.message));
        } else {
            document.exitFullscreen().catch((err) => console.error("Exit fullscreen error:", err.message));
        }
    };

    return (
        <div
            ref={containerRef}
            className={`race-flags-container ${getBackgroundClass(status)} ${!cursorVisible ? "hide-cursor" : ""}`}
            onMouseMove={handleMouseMove}
        >
            {showButton && (
                <button className="fullscreen-button" onClick={toggleFullScreen}>
                    {isFullScreen ? "Exit Fullscreen" : "Go Fullscreen"}
                </button>
            )}

            {status && (
                <div className="race-status">
                    Current Status: {status.toUpperCase()} (Session ID: {sessionId})
                </div>
            )}
        </div>
    );
};

export default RaceFlags;
