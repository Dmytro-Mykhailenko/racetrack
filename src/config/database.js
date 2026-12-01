const sequelize = require('./sequelize');
const Session = require('../models/Session');
const DriversInfo = require('../models/DriversInfo');

const syncDatabase = async () => {
    await sequelize.authenticate();
    console.log('Database connection established.');
    const existingTables = await sequelize.getQueryInterface().showAllTables();

    const models = [Session, DriversInfo];

    for (const model of models) {
        const tableName = model.getTableName();

        if (!existingTables.includes(tableName)) {
            console.log(`Table "${tableName}" not found. Creating...`);
            await model.sync({force: false});
            console.log(`Table "${tableName}" created.`);
        } else {
            console.log(`Table "${tableName}" exists. Updating schema...`);
            await model.sync({alter: true});
            console.log(`Table "${tableName}" updated.`);
        }
    }
};

module.exports = syncDatabase;