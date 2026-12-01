// src/models/DriversInfo.js
const {DataTypes} = require('sequelize');
const sequelize = require('../config/sequelize');

const DriversInfo = sequelize.define('DriversInfo', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    carNumber: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
    lapCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    lastLapTime: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    lastLapTimestamp: {
        type: DataTypes.BIGINT,
        allowNull: true
    },
    fastestLapTime: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    sessionId: {
        type: DataTypes.INTEGER,
        allowNull: false,
    },
}, {
    indexes: [
        {
            unique: true,
            fields: ['sessionId', 'carNumber'],
        },
    ],
});

module.exports = DriversInfo;
