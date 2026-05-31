module.exports = (sequelize, DataTypes) => {
  const Config = sequelize.define('Config', {
    guildId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    botSettings: {
      type: DataTypes.JSON,
      defaultValue: {
        prefix: '/',
        language: 'en',
        timezone: 'UTC',
        maintenanceMode: false,
        ownerIds: [],
        adminIds: []
      }
    },
    paymentSettings: {
      type: DataTypes.JSON,
      defaultValue: {
        upi: { enabled: true, maxUpiIdsPerUser: 3, qrCodeSize: 200 },
        ltc: { enabled: true, maxWalletsPerUser: 3, requiredConfirmations: 3, autoConfirm: true }
      }
    },
    features: {
      type: DataTypes.JSON,
      defaultValue: {
        ticketSystem: true,
        dashboard: true,
        analytics: true
      }
    }
  }, {
    timestamps: true
  });

  return Config;
};