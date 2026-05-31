module.exports = (sequelize, DataTypes) => {
  const Server = sequelize.define('Server', {
    guildId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    name: DataTypes.STRING,
    icon: DataTypes.STRING,
    ownerId: {
      type: DataTypes.STRING
    },
    settings: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        prefix: '/',
        language: 'en',
        timezone: 'UTC',
        maintenanceMode: false
      }
    },
    paymentSettings: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        upiEnabled: true,
        ltcEnabled: true,
        requiredConfirmations: 3,
        autoConfirm: true
      }
    }
  }, {
    timestamps: true
  });

  return Server;
};