# Advanced LTC Payment Bot - Documentation

This bot provides production-ready Litecoin payment tracking using completely free blockchain APIs.

## ❓ What information is required from the user?
To get started, you only need to provide:
1. **Discord Bot Token**: From the Discord Developer Portal.
2. **MySQL Credentials**: Host, User, Password, and Database name.
3. **LTC Wallet Addresses**: Public addresses to track (e.g., from Exodus).

**Note**: No private keys or paid API keys are required.

## 🚀 Setup & Hosting

### 1. Getting a Discord Bot Token
- Go to [Discord Developer Portal](https://discord.com/developers/applications).
- Create a "New Application", go to "Bot" tab, and click "Reset Token" to get your token.
- Enable all **Gateway Intents** (Guilds, Members, Message Content).

### 2. MySQL Setup
- Create a MySQL database on your VPS or Pterodactyl panel.
- Ensure the database user has permissions to create/sync tables.

### 3. Adding Tracked Wallets
- Once the bot is online, use the slash command:
  `/ltc-pro track address:your_address label:MyWallet`
- The bot will start polling this address every 20 seconds.

### 4. Hosting on VPS/Pterodactyl
- **VPS**: Run `npm install` and then `node index.js` (or use PM2).
- **Pterodactyl**: Upload all files, set the startup command to `node index.js`, and ensure your `.env` or `config.yml` is filled.

## 🔍 How it Works Internally
- **Polling**: Every 20 seconds, the bot queries Blockchair & BlockCypher public APIs for new transactions on all tracked addresses.
- **Verification**: 
  - **0 Confirmations**: Transaction is detected and marked as `Pending`.
  - **1+ Confirmations**: Transaction is verified and marked as `PAID` (Confirmed).
- **Duplicate Prevention**: Every transaction ID (TXID) is cached and checked against the database to prevent double-alerting.
- **Exodus Compatible**: Since we track the public blockchain, any transaction sent from an Exodus wallet to your tracked address will be detected instantly.

---
*Powered by BlockCode Development*
