import React, { useState, useEffect, useRef } from 'react';
import socket from "../components/socket.jsx";
import './leaderboard.css';

const statusFlags = {
    pending: "⬛",
    safe: "🟩",
    hazard: "🟨",
    danger: "🟥",
    finish: "🏁"
};

const formatTime = (timeInMs, showMilliseconds = false) => {
    if (!timeInMs || isNaN(timeInMs)) return showMilliseconds ? "--:--:---" : "--:--";

    if (showMilliseconds) {
        
        const totalSeconds = Math.floor(timeInMs / 1000); 
        const milliseconds = Math.floor(timeInMs % 1000); 
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(milliseconds).padStart(2, '0')}`;
    } else {
       
        const totalSeconds = Math.floor(timeInMs / 1000); 
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
};

const LeaderBoard = () => {
    const [drivers, setDrivers] = useState([]);
    const [error, setError] = useState(null);
    const [currentSession, setCurrentSession] = useState(null);
    const [fullscreen, setFullscreen] = useState(false);
    const [showButton, setShowButton] = useState(true);
    const hideButtonTimeout = useRef(null);
    const [cursorVisible, setCursorVisible] = useState(true);
    const cursorTimeout = useRef(null);
    const [remainingTime, setRemainingTime] = useState(null);

    const toggleFullscreen = () => {
        console.log('Toggling fullscreen:', !document.fullscreenElement);
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(err => {
                console.error('Error attempting to enable full-screen mode:', err);
            });
        } else {
            document.exitFullscreen().catch(err => {
                console.error('Error attempting to exit full-screen mode:', err);
            });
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

    useEffect(() => {
        const handleFullscreenChange = () => {
            console.log('Fullscreen state changed:', !!document.fullscreenElement);
            setFullscreen(!!document.fullscreenElement);
            setShowButton(!document.fullscreenElement);
            if (hideButtonTimeout.current) {
                clearTimeout(hideButtonTimeout.current);
                hideButtonTimeout.current = null;
            }
        };

        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('mousemove', handleMouseMove);

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('mousemove', handleMouseMove);
            if (hideButtonTimeout.current) {
                clearTimeout(hideButtonTimeout.current);
            }
        };
    }, [fullscreen]);

    const intervalRef = useRef(null);

    useEffect(() => {
        let isMounted = true;

        const processSessionData = (sessions) => {
            if (!isMounted) return;

            console.log('=== Received sessions ===', sessions);

            if (!sessions || sessions.length === 0) {
                console.log('No sessions available');
                setError('No sessions available.');
                setCurrentSession(null);
                setDrivers([]);
                setRemainingTime(null);
                return;
            }

            const session = sessions.find(session =>
                session.state === "active" || session.state === "inactive"
            );

            if (session) {
                console.log('Selected session:', session);
                console.log('DriversInfo from session:', session.drivers);

                setCurrentSession(session);

                const sortedDrivers = (session.drivers || [])
                    .map(driver => ({
                        ...driver,
                        lapCount: driver.lapCount || 0,
                        fastestLapTime: driver.fastestLapTime || null
                    }))
                    .sort((a, b) => {
                        const aTime = a.fastestLapTime || Infinity;
                        const bTime = b.fastestLapTime || Infinity;
                        return aTime - bTime;
                    });

                console.log('Sorted DriversInfo:', sortedDrivers);
                setDrivers(sortedDrivers);
                setError(null);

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
                    setRemainingTime(0);
                    clearInterval(intervalRef.current);
                } else {
                    setRemainingTime(currentRemainingTime);

                    if (session.state === "active") {
                        clearInterval(intervalRef.current);
                        console.log('Starting timer for session ID:', session.id);
                        intervalRef.current = setInterval(() => {
                            if (isMounted) {
                                setRemainingTime(prevTime => {
                                    const newTime = prevTime - 1;
                                    if (newTime <= 0 || session.status === "finish") {
                                        clearInterval(intervalRef.current);
                                        return 0;
                                    }
                                    return newTime;
                                });
                            }
                        }, 1000);
                    } else {
                        clearInterval(intervalRef.current);
                    }
                }
            } else {
                console.log('No active or inactive session found');
                setError('No active or inactive session found.');
                setCurrentSession(null);
                setDrivers([]);
                setRemainingTime(null);
                clearInterval(intervalRef.current);
            }
        };

        socket.emit('getSessions', 'leaderboard', (response) => {
            console.log('Initial response:', response);
            if (response.success) {
                processSessionData(response.sessions);
            } else {
                setError('Failed to fetch sessions.');
            }
        });

        socket.on('sessionsUpdated', (sessions) => {
            console.log('=== Real-time update received ===', sessions);
            processSessionData(sessions);
        });

        return () => {
            isMounted = false;
            clearInterval(intervalRef.current);
            socket.off('sessionsUpdated', processSessionData);
        };
    }, []);

    useEffect(() => {
        console.log('Drivers state updated:', drivers);
    }, [drivers]);

    return (
        <div className={`leaderboard ${fullscreen ? 'fullscreen' : ''}`}
             onMouseMove={handleMouseMove}
             style={cursorStile}
        >
            {showButton && (
                <button onClick={toggleFullscreen} className="fullscreen-toggle">
                    {fullscreen ? 'Exit Fullscreen' : 'Go Fullscreen'}
                </button>
            )}
            {!fullscreen && <h2>Leader Board</h2>}
            {error && (
                <div className="error centered">{error}</div>
            )}
            {currentSession && (
                <div className="current-session">
                    <p>Current session: {currentSession.state} (ID: {currentSession.id})</p>
                    <p>Remaining Time: {currentSession.status !== "finish" ? formatTime(remainingTime * 1000, false) : "Finished"}</p>
                    <p>Status: {statusFlags[currentSession.status] || "⬛"}</p>
                </div>
            )}
            {drivers.length > 0 && currentSession && (
                <table>
                    <thead>
                    <tr>
                        <th>Place</th>
                        <th>Car Number</th>
                        <th>Name</th>
                        <th>Current Lap</th>
                        <th>Fastest Lap</th>
                    </tr>
                    </thead>
                    <tbody>
                    {drivers.map((driver, index) => (
                        <tr key={driver.id}>
                            <td>{index + 1}</td>
                            <td>{driver.carNumber || "N/A"}</td>
                            <td>{driver.name}</td>
                            <td>{driver.lapCount || 0}</td>
                            <td>{formatTime(driver.fastestLapTime, true)}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default LeaderBoard;