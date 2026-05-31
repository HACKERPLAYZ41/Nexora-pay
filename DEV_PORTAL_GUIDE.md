# Discord Developer Portal Setup Guide 🚀

Follow these steps to make your bot universal (work in DMs and all servers) and ensure slash commands (`/`) appear for everyone.

## 1. Adding `bot` Scope to Installation Settings
This ensures that whenever someone adds the app, it has the correct permissions.

1.  Open the [Discord Developer Portal](https://discord.com/developers/applications).
2.  Select your bot (QR-BOT).
3.  Go to the **Installation** tab in the sidebar.
4.  Scroll down to **Default Install Settings**.
5.  In the **User Install** section, look at the **Scopes** box.
6.  Click inside the box and select **`bot`** from the list. (It should now show both `applications.commands` and `bot`).
7.  Do the same for the **Guild Install** section below it.
8.  **Important:** Click the green **Save Changes** button at the bottom.

## 2. Generate the "User Install" Link
To use the bot in DMs or any server without inviting it manually everywhere, you must install it to your user account.

1.  Go to the **OAuth2** tab in the sidebar.
2.  Scroll down to the very bottom.
3.  Find the **Integration Type** dropdown menu.
4.  Change it from `Guild Install` to **`User Install`**.
5.  Copy the **Generated URL**.
6.  Paste this link into your browser and click **"Try it out"** or **"Install"**.

## 3. Enable Privileged Intents
Ensure the bot can read member data for your whitelist system.

1.  Go to the **Bot** tab in the sidebar.
2.  Scroll down to **Privileged Gateway Intents**.
3.  Enable all three:
    - [x] **Presence Intent**
    - [x] **Server Members Intent**
    - [x] **Message Content Intent**
4.  Click **Save Changes**.

## 4. Final Steps
1.  **Restart the Bot:** Go to your Pterodactyl panel and run `node index.js`.
2.  **Wait & Refresh:** Global commands take a few minutes to update. Tell your friend to restart their Discord (`Ctrl + R`).
3.  **Check Whitelist:** Make sure you have added their User ID in your **Dashboard Whitelist Manager**.

---
*Powered by BlockCode Development*
