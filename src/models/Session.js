const {DataTypes} = require('sequelize');
const sequelize = require('../config/sequelize');
const DriversInfo = require('./DriversInfo');

const Session = sequelize.define('Session', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    state: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    startTime: {
        type: DataTypes.DATE,
        allowNull: true,
    },
    endTime: {
        type: DataTypes.DATE,
        allowNull: true,
    },
});

Session.hasMany(DriversInfo, {as: 'drivers', foreignKey: 'sessionId', onDelete: 'CASCADE'});
DriversInfo.belongsTo(Session, {foreignKey: 'sessionId'});

module.exports = Session;
