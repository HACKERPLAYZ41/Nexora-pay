module.exports = (sequelize, DataTypes) => {
  const Transaction = sequelize.define('Transaction', {
    transactionId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    type: {
      type: DataTypes.ENUM('upi', 'ltc'),
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(15, 4),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'INR'
    },
    senderId: {
      type: DataTypes.STRING,
      allowNull: false
    },
    receiverId: {
      type: DataTypes.STRING,
      allowNull: false
    },
    receiverAddress: {
      type: DataTypes.STRING,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirming', 'confirmed', 'failed', 'cancelled'),
      allowNull: false,
      defaultValue: 'pending'
    },
    confirmations: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    requiredConfirmations: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 3
    },
    hash: {
      type: DataTypes.STRING,
      allowNull: true
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    proof: {
      type: DataTypes.STRING,
      allowNull: true
    }
  }, {
    timestamps: true
  });

  return Transaction;
};