import React, { useState, useEffect, useCallback } from "react";
import socket from "../components/socket.jsx";
import "./raceControl.css"; // Import the updated CSS with renamed classes

const RaceControl = () => {
  const [sessions, setSessions] = useState(null);
  const [currentSession, setCurrentSession] = useState(null);
  const [error, setError] = useState(null);
  const [raceStarted, setRaceStarted] = useState(false);
  const [timer, setTimer] = useState(0);

  // Helper function to find the next appropriate session
  const findNextSession = useCallback((sessionsList) => {
    if (!sessionsList || sessionsList.length === 0) return null;
    
    // Filter out inactive sessions first
    const activeSessions = sessionsList.filter(s => s.state !== "inactive");
    if (activeSessions.length === 0) return null;

    let activeSession = activeSessions
      .filter(s => s.state === "active")
      .sort((a, b) => a.id - b.id)[0];
      
    if (activeSession) return activeSession;
    
    // First, try to find a session with 'preparing' state
    let preparingSession = activeSessions
      .filter(s => s.state === "preparing")
      .sort((a, b) => a.id - b.id)[0];
      
    if (preparingSession) return preparingSession;
    
    // If no preparing sessions, try to find a session with 'pending' state
    let pendingSession = activeSessions
      .filter(s => s.state === "pending")
      .sort((a, b) => a.id - b.id)[0];
      
    if (pendingSession) return pendingSession;
    
    // Last resort: return the session with the lowest ID from active sessions
    return activeSessions.sort((a, b) => a.id - b.id)[0];
  }, []);


  // Fetch sessions on mount if not already loaded
  useEffect(() => {
    if (!sessions) {
      socket.emit("getSessions", "RaceControl", (response) => {
        console.log(Date.now(), "RaceControl sent 'getSessions' event");
        if (response.success) {
          setSessions(response.sessions);

          // Find appropriate session using the helper function
          const nextSession = findNextSession(response.sessions);
          setCurrentSession(nextSession);
        } else {
          setError(response.error);
        }
      });
    }
  }, [sessions, findNextSession]);

  // Listen for sessionsUpdated in real-time
  useEffect(() => {
    const handleSessionsUpdated = (updatedSessions) => {
      console.log(Date.now(), "RaceControl received 'sessionsUpdated' event");
      setSessions(updatedSessions);

      // If we don't have a current session, find one
      if (!currentSession) {
        const nextSession = findNextSession(updatedSessions);
        setCurrentSession(nextSession);
        return;
      }

      // Find our current session in the updated list
      const updatedSession = updatedSessions.find(
        (s) => s.id === currentSession.id
      );

      // If current session no longer exists or has become inactive/danger, only then pick a new session
      if (!updatedSession || updatedSession.state === "inactive") {
        const nextSession = findNextSession(updatedSessions);
        setCurrentSession(nextSession);
      } else {
        // Otherwise, just update the current session with any changes
        // This keeps the current active session instead of switching to a new pending one
        setCurrentSession(updatedSession);
      }
    };

    socket.on("sessionsUpdated", handleSessionsUpdated);
    return () => {
      socket.off("sessionsUpdated", handleSessionsUpdated);
    };
  }, [currentSession, findNextSession]);

  // Socket error handling
  useEffect(() => {
    socket.on("connect_error", () => setError("Failed to connect to server"));
    socket.on("connect", () => setError(null));
    return () => {
      socket.off("connect_error");
      socket.off("connect");
    };
  }, []);

  // Update raceStarted based on currentSession.state
  useEffect(() => {
    if (currentSession && currentSession.state === "active") {
      setRaceStarted(true);
    } else {
      setRaceStarted(false);
    }
  }, [currentSession]);

  // Save session
  const saveSession = useCallback((sessionData) => {
    socket.emit("saveSession", "RaceControl", sessionData, (response) => {
      if (response.success) {
        setCurrentSession(response.session);
      } else {
        console.error("Error saving session:", response.error);
      }
    });
  }, []);

  // Change session state
  const changeState = useCallback(
    (newState, sessionId) => {
      if (!sessions) return;
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) {
        console.error("Session not found");
        return;
      }
      session.state = newState;
      saveSession(session);
    },
    [sessions, saveSession]
  );

  // Auto-change pending -> preparing (only when a session is first loaded)
  useEffect(() => {
    if (currentSession && currentSession.state === "pending") {
      changeState("preparing", currentSession.id);
    }
  }, [currentSession, changeState]);

  // Timer from server data - FIXED: Stop timer when status is "finish"
  useEffect(() => {
    // Only run the timer if the session exists, has an endTime, and is not in "finish" status
    if (currentSession && currentSession.endTime && currentSession.status !== "finish") {
      const updateTimer = () => {
        const now = new Date();
        const endTime = new Date(currentSession.endTime);
        const diff = endTime - now;
        setTimer(diff > 0 ? diff : 0);
      };
      updateTimer();
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }
  }, [currentSession, currentSession?.status]);

  // Start race
  const startRaceHandler = () => {
    if (!currentSession) return;
    if (currentSession.state !== "preparing") {
      console.error("Cannot start race unless state is preparing");
      return;
    }
    const updatedSession = {
      ...currentSession,
      status: "safe",
      state: "active",
    };
    saveSession(updatedSession);
    setRaceStarted(true);
  };

  // Change status
  const changeStatus = (newStatus, sessionId) => {
    if (!sessions) return;
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) {
      console.error("Session not found");
      return;
    }
    session.status = newStatus;
    saveSession(session);
  };

  // End race
  const endRaceSessionHandler = () => {
    if (!currentSession) return;
    
    // First, change the current session state to inactive
    changeState("inactive", currentSession.id);
    changeStatus("danger", currentSession.id);
    setRaceStarted(false);
    
    // Immediately set current session to null to show "Waiting for new session"
    setCurrentSession(null);
    
    // Force a refresh of sessions from the server
    socket.emit("getSessions", "RaceControl", (response) => {
      if (response.success) {
        setSessions(response.sessions);
        const newSession = findNextSession(response.sessions);
        setCurrentSession(newSession);
      } else {
        setError(response.error);
      }
    });
  };

  // If there's an error, or if no session is selected, display a message
  if (error) {
    return <div className="race-control-error">{error}</div>;
  }
  if (!currentSession) {
    return <div className="race-control-waiting">Waiting for new session</div>;
  }
  
  // Also check for inactive state here as an additional safeguard
  if (currentSession.state === "inactive") {
    return <div className="race-control-waiting">Waiting for new session</div>;
  }

  // Render session info
  const renderSessionInfo = () => {
    const minutes = Math.floor(timer / 60000);
    const seconds = Math.floor((timer % 60000) / 1000);
    return (
      <div className="race-control-session-info">
        <h3>
          Current Session <span className="session-id">(ID: {currentSession.id})</span>
        </h3>
        <ul>
          {currentSession.drivers && currentSession.drivers.length > 0 ? (
            currentSession.drivers.map((driver) => (
              <li key={driver.id || driver.carNumber}>
                {driver.name} - Car: {driver.carNumber}
              </li>
            ))
          ) : (
            <li>No drivers assigned</li>
          )}
        </ul>
        <p>Status: {currentSession.status || "waiting"}</p>
        <p>State: {currentSession.state || "pending"}</p>
        {currentSession.endTime && (
          <p>
            Time Remaining: {minutes}:{String(seconds).padStart(2, "0")}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="race-control-container">
      <h2>Race Control Panel</h2>
      {renderSessionInfo()}
      <div className="race-control-flag-buttons">
        {!raceStarted && currentSession.state === "preparing" && (
          <button onClick={startRaceHandler}>Start Race</button>
        )}
        {raceStarted && (
          <>
            <button
              onClick={() => changeStatus("safe", currentSession.id)}
              disabled={currentSession.status === "finish"}
            >
              Safe
            </button>
            <button
              onClick={() => changeStatus("hazard", currentSession.id)}
              disabled={currentSession.status === "finish"}
            >
              Hazard
            </button>
            <button
              onClick={() => changeStatus("danger", currentSession.id)}
              disabled={currentSession.status === "finish"}
            >
              Danger
            </button>
            <button
              onClick={() => changeStatus("finish", currentSession.id)}
              disabled={currentSession.status === "finish"}
            >
              Finish
            </button>
          </>
        )}
      </div>

      {currentSession.status === "finish" && (
        <button className="race-control-end-session" onClick={endRaceSessionHandler}>
          End Race Session
        </button>
      )}
    </div>
  );
};

export default RaceControl;