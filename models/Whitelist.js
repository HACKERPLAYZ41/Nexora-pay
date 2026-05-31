const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    const Whitelist = sequelize.define('Whitelist', {
        userId: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true,
            primaryKey: true
        },
        addedBy: {
            type: DataTypes.STRING,
            allowNull: true
        }
    });

    return Whitelist;
};
