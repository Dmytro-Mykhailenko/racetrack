import React, { useState, useEffect, useRef } from 'react';
import socket from '../components/socket.jsx';
import './raceCountdown.css';

const statusFlags = {
    pending: "⬛",
    safe: "🟩",
    hazard: "🟨",
    danger: "🟥",
    finish: "🏁"
};

const RaceCountdown = () => {
    const [currentSession, setCurrentSession] = useState(null);
    const [remainingTime, setRemainingTime] = useState(null);
    const [error, setError] = useState(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showButton, setShowButton] = useState(true);
    const buttonTimeout = useRef(null);
    const containerRef = useRef(null);
    const [cursorVisible, setCursorVisible] = useState(true);
    let cursorTimeout = useRef(null);

    useEffect(() => {
        const fetchSessions = () => {
            if (socket.connected) {
                socket.emit('getSessions', 'RaceCountdown', (response) => {
                    if (response.success) {
                        const session = response.sessions.find(session =>
                            session.state === "active");

                        if (session) {
                            setCurrentSession(session);
                            updateRemainingTime(session);
                        } else {
                            setCurrentSession(null);
                            setRemainingTime(null);
                        }
                    } else {
                        setError(response.error);
                    }
                });
            }
        };

        fetchSessions();
        socket.on('sessionsUpdated', fetchSessions);
        socket.on('connect', fetchSessions);
        socket.on('connect_error', () => setError('Error connecting to the server'));

        return () => {
            socket.off('sessionsUpdated', fetchSessions);
            socket.off('connect');
            socket.off('connect_error');
        };
    }, []);

    useEffect(() => {
        if (!currentSession || !currentSession.startTime || !currentSession.endTime) return;

        const intervalId = setInterval(() => {
            updateRemainingTime(currentSession);
        }, 1000);

        return () => clearInterval(intervalId);
    }, [currentSession]);

    const updateRemainingTime = (session) => {
        const startTime = new Date(session.startTime).getTime();
        const endTime = new Date(session.endTime).getTime();
        const currentTime = new Date().getTime();

        if (isNaN(startTime) || isNaN(endTime)) {
            console.error('Invalid time data:', session);
            setRemainingTime(null);
            return;
        }

        const totalTime = (endTime - startTime) / 1000;
        let currentRemainingTime = Math.max(0, totalTime - ((currentTime - startTime) / 1000));

        if (session.status === "finish") {
            setRemainingTime("finish");
        } else {
            setRemainingTime(currentRemainingTime);
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNowFullscreen = !!document.fullscreenElement;
            setIsFullscreen(isNowFullscreen);
            setShowButton(!isNowFullscreen);

            if (isNowFullscreen) {
                document.body.style.overflow = 'hidden';
            } else {
                document.body.style.overflow = 'auto';
            }

            if (buttonTimeout.current) {
                clearTimeout(buttonTimeout.current);
                buttonTimeout.current = null;
            }
        };

        const handleMouseMove = () => {
            if (isFullscreen) {
                setShowButton(true);
                if (buttonTimeout.current) {
                    clearTimeout(buttonTimeout.current);
                }
                buttonTimeout.current = setTimeout(() => {
                    setShowButton(false);
                }, 2000);
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('mousemove', handleMouseMove);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('mousemove', handleMouseMove);
            document.body.style.overflow = 'auto';
            if (buttonTimeout.current) {
                clearTimeout(buttonTimeout.current);
            }
        };
    }, [isFullscreen]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen().catch(err => {
                console.error('Error attempting to enable full-screen mode:', err);
            });
        } else {
            document.exitFullscreen().catch(err => {
                console.error('Error attempting to exit full-screen mode:', err);
            });
        }
    };

    const formatTime = (time) => {
        const totalSeconds = Math.floor(time);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        if (minutes === 0) {
            return `${String(seconds).padStart(2, '0')}`;
        } else {
            return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
    };

    const handleMouseMove = () => {
        setShowButton(true);
        setCursorVisible(true);
        clearTimeout(cursorTimeout.current);
        
        cursorTimeout.current = setTimeout(() => {
            setCursorVisible(false);
            setShowButton(false);
        }, 2000);
    };

    const cursorStile = {
        cursor: !cursorVisible ? "none" : "default", 
    };

    return (
        <div
            ref={containerRef}
            className={`race-countdown ${isFullscreen ? 'fullscreen' : ''}`}
            onMouseMove={handleMouseMove}
            style={cursorStile}
        >
            {showButton && (
                <button onClick={toggleFullscreen} className="fullscreen-toggle">
                    {isFullscreen ? 'Exit Fullscreen' : 'Go Fullscreen'}
                </button>
            )}
            {error ? (
                <div className="error">{error}</div>
            ) : currentSession ? (
                <div className="timer-display">
                    <p className="session-id">Session ID: {currentSession.id}</p>
                    <p className="status">Status: {statusFlags[currentSession.status] || "⬛"}</p>
                    <p className={typeof remainingTime === 'number' ? 'time-left' : 'status-message'}>
                        {typeof remainingTime === 'number' ? formatTime(remainingTime) : "Session Finished"}
                    </p>
                </div>
            ) : (
                <div className="no-session">
                    <p>No active session</p>
                </div>
            )}
        </div>
    );
};

export default RaceCountdown;