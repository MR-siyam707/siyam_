const axios = require("axios");

module.exports = {
  config: {
    name: "fadd",
    aliases: ["210"],
    version: "2.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 2,
    shortDescription: {
      en: "Invite up to 250 friends to the group"
    },
    longDescription: {
      en: "This command allows group admins to invite up to 250 friends from their friend list to the current group."
    },
    category: "box chat",
    guide: {
      en: "Use {p}god to invite up to 250 friends to this group (admin only)."
    }
  },

  onStart: async function ({ api, event, usersData }) {
    const threadID = event.threadID;
    const senderID = event.senderID;

    try {
      const threadInfo = await api.getThreadInfo(threadID);
      const isAdmin = threadInfo.adminIDs.some(admin => admin.id === senderID);

      if (!isAdmin) {
        return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐃𝐄𝐍𝐈𝐄𝐃
» 💬 এই কমান্ডটি ব্যবহার
» 😝 করতে হলে আপনাকে 
» 😌 গ্রুপ অ্যাডমিন হতে হবে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          threadID
        );
      }

      const allFriends = await api.getFriendsList();

      if (!allFriends || allFriends.length === 0) {
        return api.sendMessage(
`🎁 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐄𝐌𝐏𝐓𝐘
» 💬 আপনার ফ্রেন্ডলিস্টে 
» 😳 কোনো userপাওয়া যায়নি।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          threadID
        );
      }

      const limit = 250;
      const inviteCount = Math.min(allFriends.length, limit);
      let invited = 0;

      for (let i = 0; i < inviteCount; i++) {
        try {
          await api.addUserToGroup(allFriends[i].userID, threadID);
          invited++;
        } catch (err) {
          continue;
        }
      }

      if (allFriends.length < limit) {
        return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄𝐃
» 👥 𝐈𝐍𝐕𝐈𝐓𝐄𝐃 : ${invited}
» 📝 আপনার ফ্রেন্ডলিস্টে ২৫০ 
» 🦾 জনের কম বন্ধু আছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          threadID
        );
      } else {
        return api.sendMessage(
`🎁 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄𝐃
» 👥 𝐈𝐍𝐕𝐈𝐓𝐄𝐃 : 250
» 💬 গ্রুপে সফলভাবে ২৫০ 
» ☺️ জন কে এড করা হয়েছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          threadID
        );
      }

    } catch (err) {
      console.error(err);
      return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐅𝐀𝐈𝐋𝐄𝐃
» 💬 𝐌𝐬𝐠 : সমস্যা হয়েছে
» 👏 পরে আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        event.threadID
      );
    }
  }
};
