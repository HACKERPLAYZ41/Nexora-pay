module.exports = (sequelize, DataTypes) => {
    const PaymentRequest = sequelize.define('PaymentRequest', {
        requestId: {
            type: DataTypes.STRING,
            allowNull: false,
            unique: true
        },
        userId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        serverId: {
            type: DataTypes.STRING,
            allowNull: false
        },
        amount: {
            type: DataTypes.DECIMAL(15, 4),
            allowNull: false
        },
        currency: {
            type: DataTypes.STRING,
            allowNull: false
        },
        type: {
            type: DataTypes.ENUM('upi', 'ltc'),
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM('pending', 'expired', 'completed'),
            defaultValue: 'pending'
        },
        expiresAt: {
            type: DataTypes.DATE,
            allowNull: false
        }
    }, {
        timestamps: true
    });

    return PaymentRequest;
};
