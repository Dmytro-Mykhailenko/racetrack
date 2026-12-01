// src/sockets/socket.js
const {Worker} = require('worker_threads');
const Session = require('../models/Session');
const DriversInfo = require('../models/DriversInfo');
const syncDB = require('../config/database')

const sessions = [];
let nextSessionId = 1;
let nextDriverId = 1;
const timerData = new Map();

const worker = new Worker('./src/workers/dbWorker.js');
worker.on('message', (message) => console.log(Date.now(), 'Worker response:', message));
worker.on('error', (error) => console.error(Date.now(), 'Worker error:', error));

const initializeCache = async () => {
    try {
        await syncDB().catch(error => {
            console.error('Unexpected error during database synchronization:', error);
            process.exit(1);
        });

        console.log(Date.now(), 'Database tables are ready.');
        const allSessions = await Session.findAll({
            include: {model: DriversInfo, as: 'drivers'},
        });

        nextSessionId = allSessions.length > 0 ? Math.max(...allSessions.map(s => s.id)) + 1 : 1;
        nextDriverId = allSessions.flatMap(s => s.drivers).length > 0
            ? Math.max(...allSessions.flatMap(s => s.drivers).map(d => d.id)) + 1
            : 1;

        sessions.splice(0, sessions.length, ...allSessions.map((s) => s.toJSON()));
        console.log(Date.now(), 'Sessions cache initialized with', sessions.length, 'sessions.');
    } catch (error) {
        console.error(Date.now(), 'Failed to initialize sessions cache:', error);
    }
};

module.exports = async (io) => {
    const startRaceTimer = (session) => {
        if (!session) return;
        const sessionId = session.id;

        const duration = process.env.npm_lifecycle_event === "dev" ? 60 * 1000 : 10 * 60 * 1000;
        console.log(process.env.npm_lifecycle_event, duration)
        const startTime = new Date();
        const endTime = new Date(startTime.getTime() + duration);

        session.startTime = startTime;
        session.endTime = endTime;

        if (timerData.has(sessionId)) clearTimeout(timerData.get(sessionId));

        console.log(`Timer started for session ${sessionId}, ends at ${endTime}`);

        const timer = setTimeout(async () => {
            const finishedSession = sessions.find(s => s.id === sessionId);
            if (finishedSession) {
                finishedSession.status = "finish";
                saveToDatabase(finishedSession);
            }
            timerData.delete(sessionId);
            console.log(`Timer deleted for session ${sessionId}`);
        }, duration);

        timerData.set(sessionId, timer);
    };

    const restoreRaceTimers = () => {
        const activeSession = sessions.find(s => s.state === 'active' && s.status !== 'finished' && s.startTime && s.endTime);
        if (!activeSession) return;
        const sessionId = activeSession.id;
        const remainingTime = new Date(activeSession.endTime) - new Date();

        if (remainingTime > 0) {
            console.log(`Restoring timer for session ${activeSession.id}, remaining: ${remainingTime / 1000} sec`);
            const timer = setTimeout(async () => {
                const finishedSession = sessions.find(s => s.id === sessionId);
                if (finishedSession) {
                    finishedSession.status = "finish";
                    saveToDatabase(finishedSession);
                }
                timerData.delete(sessionId);
                console.log(`Timer deleted for session ${sessionId}`);
            }, remainingTime);
            timerData.set(sessionId, timer);
        } else {
            activeSession.status = "finish";
            saveToDatabase(activeSession)
        }
    };

    const saveToDatabase = (session) => {
        worker.postMessage({type: 'save', session});
        io.emit('sessionsUpdated', sessions);
        console.log(Date.now(), 'Server sent "sessionsUpdated" event');
    };

    const deleteFromDatabase = (sessionId) => {
        deleteFromDatabaseSilent(sessionId);
        io.emit('sessionsUpdated', sessions);
        console.log(Date.now(), 'Server sent "sessionsUpdated" event');
    };

    const deleteFromDatabaseSilent = (sessionId) => {
        worker.postMessage({type: 'delete', sessionId});
    }

    const deleteSessionFromCache = (sessionId) => {
        const index = sessions.findIndex((s) => s.id === sessionId);
        if (index === -1) {
            return false;
        }
        return sessions.splice(index, 1)[0];
    }

    await initializeCache();
    restoreRaceTimers()

    io.on('connection', (socket) => {
        console.log(Date.now(), 'Client connected:', socket.id);

        socket.on('getSessions', (caller, callback) => {
            console.log(Date.now(), caller, 'called "getSessions" event');
            try {
                callback({success: true, sessions});
            } catch (error) {
                callback({success: false, error: 'Failed to fetch sessions.'});
            }
        });

        socket.on('saveSession', (caller, sessionData, callback) => {
            console.log(Date.now(), caller, 'called "saveSession" event');

            let session = sessions.find(s => s.id === sessionData.id);

            if (!session) {
                session = {...sessionData, id: nextSessionId++, drivers: []};
                sessions.push(session);
            } else {
                const sessionId = sessionData.id;
                //If the current session gets the finish status, it can no longer change the status
                if (session.status==='finish' && session.state === 'active' && sessionData.status !== 'finish') {
                    sessionData.status = 'finish';
                    console.log('It is impossible to change the status of the finished active session', sessionId)

                }
                //if session finished it delete the timer
                if (sessionData.status === 'finish' && timerData.has(sessionId)) {
                    clearTimeout(timerData.get(sessionId));
                    timerData.delete(sessionId);
                    console.log(`Timer deleted for session ${sessionId}`);
                }

                Object.assign(session, sessionData);
            }

            session.drivers = sessionData.drivers.map(driver => {
                if (!driver.id) driver.id = nextDriverId++;
                return driver;
            });

            if (session.state === 'active' && !session.startTime && session.status === 'safe') {
                startRaceTimer(session)
            }

            if (session.state === 'active') {
                const sessionToDelete = sessions.find(s => s.state === 'inactive');
                if (sessionToDelete) {
                    deleteSessionFromCache(sessionToDelete.id);
                    deleteFromDatabaseSilent(sessionToDelete.id)
                }
            }

            saveToDatabase(session);

            callback({success: true, session});
        });

        socket.on('deleteSession', (caller, sessionId, callback) => {
            console.log(Date.now(), caller, 'called "deleteSession" event');

            const deletedSession = deleteSessionFromCache(sessionId);
            if (deletedSession) {
                deleteFromDatabase(deletedSession.id)
                callback({success: true});
            } else {
                callback({success: false, error: 'Session not found.'});
            }
        });
    });
};
