module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    discordId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false
    },
    avatar: DataTypes.STRING,
    discriminator: DataTypes.STRING,
    roles: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: ['client']
    },
    upiIds: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: []
    },
    ltcWallets: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: []
    }
  }, {
    timestamps: true
  });

  return User;
};