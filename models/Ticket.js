module.exports = (sequelize, DataTypes) => {
    const Ticket = sequelize.define('Ticket', {
        ticketId: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        guildId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        userId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        channelId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        type: {
            type: DataTypes.STRING,
            defaultValue: 'General'
        },
        status: {
            type: DataTypes.ENUM('open', 'closed'),
            defaultValue: 'open'
        },
        closedBy: {
            type: DataTypes.STRING,
            allowNull: true
        },
        closedAt: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        timestamps: true
    });

    return Ticket;
};
