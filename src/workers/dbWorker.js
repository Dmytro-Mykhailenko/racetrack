const {parentPort} = require('worker_threads');
const Session = require('../models/Session');
const DriversInfo = require('../models/DriversInfo');

parentPort.on('message', async (message) => {
    if (message.type === 'save') {
        await saveSessionToDatabase(message.session);
    } else if (message.type === 'delete') {
        await deleteSessionFromDatabase(message.sessionId);
    }
});

const saveSessionToDatabase = async (session) => {
    console.log(Date.now(), `Worker received session ${session.id} to save...`);

    try {
        let dbSession = await Session.findByPk(session.id, {
            include: {model: DriversInfo, as: 'drivers'},
        });

        if (!dbSession) {
            dbSession = await Session.create({...session});
        }

        await dbSession.set(session).save();

        await syncDrivers(session.id, session.drivers);

        parentPort.postMessage(`Session ${session.id} saved to database.`);
    } catch (error) {
        console.error(Date.now(), `Error saving session ${session.id}:`, error);
    }
};

const deleteSessionFromDatabase = async (sessionId) => {
    console.log(Date.now(), `Worker received session ${sessionId} to delete...`);

    try {
        await DriversInfo.destroy({where: {sessionId}});
        await Session.destroy({where: {id: sessionId}});

        parentPort.postMessage(`Session ${sessionId} deleted from database.`);
    } catch (error) {
        console.error(Date.now(), `Error deleting session ${sessionId}:`, error);
    }
};

const syncDrivers = async (sessionId, drivers) => {
    const existingDrivers = await DriversInfo.findAll({where: {sessionId}});

    for (const driver of drivers) {
        if (existingDrivers.some(existingDriver => existingDriver.id === driver.id)) {
            await DriversInfo.update(driver, {where: {id: driver.id}});
        } else {
            await DriversInfo.create({...driver, sessionId});
        }
    }

    const newDriverIds = drivers.map((d) => d.id);
    const driversToDelete = existingDrivers.filter((d) => !newDriverIds.includes(d.id));
    await DriversInfo.destroy({where: {id: driversToDelete.map((d) => d.id)}});
};
