const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

/**
 * Generate a payment embed for UPI or LTC payments
 */
async function generatePaymentEmbed(options) {
  const { type, upiId, address, amount, note, user, qrCodeData, transactionId } = options;

  const embed = new EmbedBuilder()
    .setColor('#0099ff')
    .setTitle(`${type.toUpperCase()} Payment Request`)
    .setAuthor({
      name: user.username,
      iconURL: user.displayAvatarURL()
    })
    .setTimestamp();

  if (type === 'upi') {
    embed
      .setDescription(`**UPI ID:** ${upiId}\n**Amount:** ₹${amount || 'Any'}\n**Note:** ${note || 'No note provided'}`)
      .addFields(
        { name: 'Payment Details', value: `Pay to: **${upiId}**\nAmount: **₹${amount || 'Any'}**`, inline: true },
        { name: 'Transaction ID', value: transactionId || 'N/A', inline: true }
      );
  } else if (type === 'ltc') {
    embed
      .setDescription(`**LTC Address:** ${address}\n**Amount:** ${amount || 'Any'} LTC\n**Note:** ${note || 'No note provided'}`)
      .addFields(
        { name: 'Payment Details', value: `Address: **${address}**\nAmount: **${amount || 'Any'} LTC**`, inline: true },
        { name: 'Transaction ID', value: transactionId || 'N/A', inline: true }
      );
  }

  // Add QR code as image if available
  if (qrCodeData) {
    embed.setImage('attachment://qrcode.png');
  }

  // Add buttons
  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setLabel('Copy Address/UPI')
        .setStyle(ButtonStyle.Primary)
        .setCustomId(`copy_${type}_${transactionId || 'new'}`),
      new ButtonBuilder()
        .setLabel('Confirm Payment')
        .setStyle(ButtonStyle.Success)
        .setCustomId(`confirm_${type}_${transactionId || 'new'}`),
      new ButtonBuilder()
        .setLabel('View on Explorer')
        .setStyle(ButtonStyle.Link)
        .setURL(type === 'ltc' 
          ? `https://blockchair.com/litecoin/transaction/${transactionId || ''}`
          : `https://upiqr.in/${upiId || ''}`)
    );

  return { embed, row, qrCodeData };
}

/**
 * Generate a transaction status embed
 */
function generateTransactionStatusEmbed(transaction) {
  const statusColors = {
    pending: '#ff9900',
    confirming: '#ffcc00',
    confirmed: '#00ff00',
    failed: '#ff0000',
    cancelled: '#808080'
  };

  const embed = new EmbedBuilder()
    .setColor(statusColors[transaction.status] || '#ffffff')
    .setTitle(`Transaction: ${transaction.transactionId}`)
    .addFields(
      { name: 'Type', value: transaction.type.toUpperCase(), inline: true },
      { name: 'Amount', value: `${transaction.amount} ${transaction.currency}`, inline: true },
      { name: 'Status', value: transaction.status.toUpperCase(), inline: true },
      { name: 'Created', value: `<t:${Math.floor(transaction.createdAt.getTime() / 1000)}:F>`, inline: true }
    )
    .setTimestamp();

  if (transaction.confirmations > 0) {
    embed.addFields({ name: 'Confirmations', value: `${transaction.confirmations}/3`, inline: true });
  }

  if (transaction.note) {
    embed.addFields({ name: 'Note', value: transaction.note });
  }

  return embed;
}

/**
 * Generate a user info embed
 */
function generateUserInfoEmbed(user) {
  return new EmbedBuilder()
    .setColor('#0099ff')
    .setTitle('User Information')
    .setThumbnail(user.avatarURL())
    .addFields(
      { name: 'Username', value: user.username, inline: true },
      { name: 'Discriminator', value: user.discriminator, inline: true },
      { name: 'ID', value: user.id, inline: true }
    )
    .setTimestamp();
}

/**
 * Generate a server info embed
 */
function generateServerInfoEmbed(guild) {
  return new EmbedBuilder()
    .setColor('#0099ff')
    .setTitle('Server Information')
    .setThumbnail(guild.iconURL())
    .addFields(
      { name: 'Name', value: guild.name, inline: true },
      { name: 'ID', value: guild.id, inline: true },
      { name: 'Members', value: guild.memberCount.toString(), inline: true },
      { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:F>`, inline: true }
    )
    .setTimestamp();
}

module.exports = {
  generatePaymentEmbed,
  generateTransactionStatusEmbed,
  generateUserInfoEmbed,
  generateServerInfoEmbed
};