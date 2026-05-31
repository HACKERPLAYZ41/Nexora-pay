const axios = require('axios');

const BLOCKCHAIR_API = 'https://api.blockchair.com/litecoin';
const BLOCKCYPHER_API = 'https://api.blockcypher.com/v1/ltc/main';
const TOKEN = process.env.BLOCKCYPHER_TOKEN;

/**
 * Verify an LTC transaction using Blockchair Public API with fallback to BlockCypher
 */
async function verifyLtcTransaction(txid) {
  try {
    // Blockchair (No token needed)
    const response = await axios.get(`${BLOCKCHAIR_API}/dashboard/transaction?q=${txid}`);
    if (response.data?.data?.[txid]) {
      const txData = response.data.data[txid].transaction;
      return {
        found: true,
        txid: txid,
        amount: txData.value / 100000000,
        confirmations: txData.confirmations,
        timestamp: txData.time,
        status: txData.confirmations >= 1 ? 'confirmed' : 'pending'
      };
    }
  } catch (error) {
    // Fallback or move to BlockCypher
  }

  try {
    // BlockCypher (With User Token)
    const url = `${BLOCKCYPHER_API}/txs/${txid}${TOKEN ? `?token=${TOKEN}` : ''}`;
    const response = await axios.get(url);
    const data = response.data;
    return {
      found: true,
      txid: txid,
      amount: data.total / 100000000,
      confirmations: data.confirmations,
      timestamp: data.received,
      status: data.confirmations >= 1 ? 'confirmed' : 'pending'
    };
  } catch (err) {
    console.error('LTC Transaction Verification Failed:', err.message);
    return { found: false, error: err.message };
  }
}

/**
 * Get LTC address balance and history
 */
async function getLtcAddressTransactions(address, limit = 5) {
  try {
    // Try Blockchair First
    const response = await axios.get(`${BLOCKCHAIR_API}/dashboard/address?addresses=${address}`);
    if (response.data?.data?.[address]) {
      const addressData = response.data.data[address];
      return {
        found: true,
        address,
        balance: addressData.address.balance / 100000000,
        unconfirmed: (addressData.address.unconfirmed_balance || 0) / 100000000,
        transactions: (addressData.transactions || []).slice(0, limit).map(tx => ({
          txid: tx.hash,
          value: tx.value / 100000000,
          confirmations: tx.confirmations,
          timestamp: tx.time,
          type: tx.balance_change > 0 ? 'received' : 'sent'
        }))
      };
    }
  } catch (error) {
    // Proceed to BlockCypher fallback
  }

  try {
    // BlockCypher (With User Token)
    const url = `${BLOCKCYPHER_API}/addrs/${address}${TOKEN ? `?token=${TOKEN}` : ''}`;
    const response = await axios.get(url);
    const data = response.data;
    return {
      found: true,
      address,
      balance: data.balance / 100000000,
      unconfirmed: (data.unconfirmed_balance || 0) / 100000000,
      transactions: (data.txrefs || []).slice(0, limit).map(tx => ({
        txid: tx.tx_hash,
        value: tx.value / 100000000,
        confirmations: tx.confirmations,
        timestamp: tx.confirmed || tx.received,
        type: tx.tx_input_n < 0 ? 'received' : 'sent'
      }))
    };
  } catch (err) {
    console.error('LTC Address Lookup Failed:', err.message);
    return { found: false, error: err.message };
  }
}

module.exports = {
  verifyLtcTransaction,
  getLtcAddressTransactions,
  getLtcAddressBalance: getLtcAddressTransactions
};