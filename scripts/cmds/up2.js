
module.exports = {
  config: {
    name: "up2",
    aliases: ["upt2"],
    version: "2.0",
    author: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    category: "general",
    guide: {
      en: "Use {p}up2 to display persistent uptime and user stats."
    }
  },

  onStart: async function ({ api, event, usersData, threadsData }) {
    try {
      const allUsers = await usersData.getAll();
      const allThreads = await threadsData.getAll();

      const uptimeData = await require("../persistentUptime").getPersistentUptime();

      const uptimeString =
        `${uptimeData.days}𝗗 ${uptimeData.hours}𝗛 ` +
        `${uptimeData.minutes}𝗠 ${uptimeData.seconds}𝗦`;

      const msg =
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
───────────────
» 🎀 𝗨𝗣𝗧𝗜𝗠𝗘 𝗦𝗧𝗔𝗧𝗦:
» 🐤 𝗨𝗽𝘁𝗶𝗺𝗲: ${uptimeString}
» 👥 𝗧𝗼𝘁𝗮𝗹 𝗨𝘀𝗲𝗿𝘀: ${allUsers.length.toLocaleString()}
» 💬 𝗧𝗼𝘁𝗮𝗹 𝗚𝗿𝗼𝘂𝗽𝘀: ${allThreads.length.toLocaleString()}
───────────────
 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      api.sendMessage(msg, event.threadID, event.messageID);
    } catch (error) {
      console.error("UP2 ERROR:", error);
      api.sendMessage(
        `───────────────
» ❌ 𝗔𝗻 𝗲𝗿𝗿𝗼𝗿 𝗼𝗰𝗰𝘂𝗿𝗿𝗲𝗱.
───────────────
» 👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝗦𝗔𝗡`,
        event.threadID,
        event.messageID
      );
    }
  }
};
