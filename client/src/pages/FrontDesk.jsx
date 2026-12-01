import React, {useState, useEffect} from 'react';
import socket from "../components/socket.jsx";
import "./FrontDesk.css";

const FrontDesk = () => {
    const [sessions, setSessions] = useState(null);
    const [currentSession, setCurrentSession] = useState(null);
    const [error, setError] = useState(null);

    // Load sessions on component mount
    useEffect(() => {
        if (!sessions) {
            socket.emit('getSessions', 'FrontDesk', (response) => {
                console.log(Date.now(), 'FrontDesk', 'sent "getSessions" event and received callback');
                if (response.success) {
                    setSessions(response.sessions);
                } else {
                    setError(response.error);
                }
            });
        }
    }, [sessions]);

    // Listen for session updates and keep current session in sync
    useEffect(() => {
        const handleSessionsUpdated = (updatedSessions) => {
            console.log(Date.now(), 'FrontDesk', 'received "sessionsUpdated" event');
            setSessions(updatedSessions);
            if (currentSession && currentSession.id) {
                const updatedSession = updatedSessions.find((session) => session.id === currentSession.id);
                if (updatedSession) {
                    setCurrentSession(updatedSession);
                }
            }
        };

        socket.on('sessionsUpdated', handleSessionsUpdated);

        return () => {
            socket.off('sessionsUpdated', handleSessionsUpdated);
        };
    }, [currentSession]);

    // Create a new empty session
    const createSession = () => {
        setCurrentSession({status: 'danger', state: 'pending', drivers: []});
    };

    // Save session to the server
    const saveSession = (sessionData) => {
        if (!sessionData || sessionData.drivers.length === 0) {
            alert('Cannot save a session without drivers.');
            return;
        }

        socket.emit('saveSession', 'FrontDesk', sessionData, (response) => {
            console.log(Date.now(), 'FrontDesk', 'sent "saveSession" and received callback')
            if (response.success) {
                if (!sessionData.id) {
                    setCurrentSession(response.session);
                }
            } else {
                alert(`Error saving session: ${response.error}`);
            }
        });
    };

    // Delete session from the server
    const deleteSession = (sessionId) => {
        if (!window.confirm('Are you sure you want to delete this session?')) return;
        if (currentSession && currentSession.id === sessionId) {
            setCurrentSession(null);
        }
        socket.emit('deleteSession', 'FrontDesk', sessionId, (response) => {
            console.log(Date.now(), 'FrontDesk', 'sent "deleteSession" and received callback')
            if (!response.success) {
                alert(`Error deleting session: ${response.error}`);
            }
        });
    };

    // Add a new driver to the current session
    const addDriver = (driverName) => {
        if (!currentSession) return;

        if (!isDriverNameCorrect(driverName)) return;

        if (currentSession.drivers.some((driver) => driver.name === driverName)) {
            alert('Driver name must be unique.');
            return;
        }

        if (currentSession.drivers.length >= 8) {
            alert('Cannot add more than 8 drivers to a session.');
            return;
        }

        // Find the next available car number
        const assignedNumbers = currentSession.drivers.map((driver) => driver.carNumber);
        let carNumber = 1;
        while (assignedNumbers.includes(carNumber)) {
            carNumber++;
        }

        const newDriver = {name: driverName, carNumber};

        saveSession({...currentSession, drivers: [...currentSession.drivers, newDriver]});
    };

    // Update driver name in the current session
    const updateDriverName = (index, newName) => {
        if (!currentSession) return;

        if (!isDriverNameCorrect(newName)) return;

        if (currentSession.drivers.some((driver, i) => i !== index && driver.name === newName)) {
            alert('Driver name must be unique.');
            return;
        }

        const updatedDrivers = [...currentSession.drivers];
        updatedDrivers[index].name = newName;

        const updatedSession = {...currentSession, drivers: updatedDrivers};

        setCurrentSession(updatedSession);

        if (updatedSession.id) {
            saveSession(updatedSession);
        }
    };

    // Update car number in the current session
    const updateCarNumber = (index, newNumber) => {
        if (!currentSession) return;

        if (!newNumber || !Number.isInteger(+newNumber)) {
            alert('Car number must be a valid number.');
            return;
        }

        if (currentSession.drivers.some((driver, i) => i !== index && driver.carNumber === +newNumber)) {
            alert('Car number must be unique.');
            return;
        }
        const updatedDrivers = [...currentSession.drivers];
        updatedDrivers[index].carNumber = +newNumber;

        const updatedSession = {...currentSession, drivers: updatedDrivers};

        setCurrentSession(updatedSession);

        if (updatedSession.id) {
            saveSession(updatedSession);
        }
    };

    // Validate if a name contains only letters, spaces and dashes
    function isValidName(name) {
        const regex = /^\p{L}+([-\s]\p{L}+)*$/u;
        return regex.test(name);
    }

    // Comprehensive name validation with user feedback
    function isDriverNameCorrect(name) {
        if (!name || name.trim() === '') {
            alert('Driver name cannot be empty.');
            return false;
        }
        if (name.length > 25) {
            alert('The driver name length should not exceed 25 characters.');
            return false;
        }
        if (!isValidName(name)) {
            alert('The name can only contain letters, spaces and dashes.');
            return false;
        }
        return true;
    }

    // Remove a driver from the current session
    const removeDriver = (index) => {
        if (!currentSession) return;

        const updatedDrivers = [...currentSession.drivers];
        updatedDrivers.splice(index, 1);

        // If no drivers left, delete the session
        if (updatedDrivers.length === 0) {
            if (currentSession.id) {
                deleteSession(currentSession.id);
            }
            setCurrentSession(null);
            return;
        }

        setCurrentSession((prev) => ({...prev, drivers: updatedDrivers}));
        saveSession({...currentSession, drivers: updatedDrivers});
    };

    return (
        <div className="front-desk-container">
            <h1>Front Desk</h1>
            {error && <div className="error">{error}</div>}

            {/* Create new session button */}
            <button className="primary" onClick={createSession}>Create New Session</button>

            {/* Session editor section */}
            {currentSession && (
                <div className="session-editor">
                    <h2>Editing Session #{currentSession.id || 'New'}</h2>

                    {/* Drivers list with editable fields */}
                    <ul className="drivers-list">
                        {currentSession.drivers
                            .sort((a, b) => a.id - b.id)
                            .map((driver, index) => (
                                <li key={driver.id || index} className="driver-item">
                                    <input
                                        type="text"
                                        defaultValue={driver.name}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                updateDriverName(index, e.target.value);
                                            }
                                        }}
                                        maxLength="25"
                                        onBlur={(e) => updateDriverName(index, e.target.value)}
                                        placeholder="Driver Name"
                                    />
                                    <input
                                        type="number"
                                        defaultValue={driver.carNumber}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                updateCarNumber(index, e.target.valueAsNumber);
                                            }
                                        }}
                                        maxLength="9"
                                        onBlur={(e) => updateCarNumber(index, e.target.valueAsNumber)}
                                        placeholder="Car Number"
                                    />
                                    <button className="danger" onClick={() => removeDriver(index)}>Remove</button>
                                </li>
                            ))}
                    </ul>

                    {/* Add new driver input field */}
                    <div className="add-driver-container">
                        <input
                            type="text"
                            placeholder="Add Driver Name"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    addDriver(e.target.value);
                                    e.target.value = '';
                                }
                            }}
                            maxLength="25"
                        />
                        <button onClick={() => setCurrentSession(null)}>Close Editing</button>
                    </div>
                </div>
            )}

            <hr/>

            {/* Sessions list section */}
            {sessions && sessions.length > 0 && (
                <div className="sessions-grid">
                    <h2>Sessions</h2>
                    {sessions
                        .sort((a, b) => b.id - a.id)
                        .map((session) => {
                            // Skip active or inactive sessions
                            if (['active', 'inactive'].includes(session.state)) return null;

                            return (
                                <div key={session.id} className="session-card">
                                    <div className="session-header">
                                        <span className="session-title">Session ID #{session.id}</span>
                                        <div className="session-actions">
                                            <button onClick={() => setCurrentSession(session)}>Edit</button>
                                            <button className="danger"
                                                    onClick={() => deleteSession(session.id)}>Delete
                                            </button>
                                        </div>
                                    </div>

                                    {/* Session drivers table */}
                                    <div className="session-table-container">
                                        <table className="session-table">
                                            <thead>
                                            <tr>
                                                <th>Driver Name</th>
                                                <th>Car Number</th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {session.drivers
                                                .sort((a, b) => a.id - b.id)
                                                .map((driver, i) => (
                                                    <tr key={driver.id || i}>
                                                        <td>{driver.name}</td>
                                                        <td>{driver.carNumber}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            );
                        })}
                </div>
            )}
        </div>
    );
};

export default FrontDesk;