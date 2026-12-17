const { getTime } = global.utils;

const LIST_LIMIT = 3;
const BAN_REASON = "Banned by bot owner";

function getGroupName(group) {
  return group.threadName || "Unnamed Group";
}

function makeGroupList(groups, title, instruction) {
  const idEmojis = [
    "🆔", "🔢", "🔑", "🧬", "🧮",
    "📟", "🎛️", "⚙️", "🔗", "📊",
    "📈", "📉", "🗃️", "🧾", "🗝️"
  ];

  const lines = [
    "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑",
    "───────────────",
    `» 📋 ${title}`,
    "───────────────"
  ];

  groups.forEach((group, index) => {
    const em2 = idEmojis[index % idEmojis.length];
    lines.push(`» ${index + 1}. ${getGroupName(group)}`);
    lines.push(`» ${em2} 𝐈𝐃: ${group.threadID}`);
  });

  lines.push("───────────────");
  lines.push(`» ↩️ ${instruction}`);
  lines.push(`» 🔢 একটি লিস্ট থেকে সর্বোচ্চ ${LIST_LIMIT}টি আলাদা গ্রুপ নির্বাচন করা যাবে`);
  lines.push("───────────────");
  lines.push("» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧");

  return lines.join("\n");
}

module.exports = {
  config: {
    name: "gcban",
    aliases: ["gclist", "gcbanlist"],
    version: "1.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 2,
    description: {
      bn: "সব গ্রুপের তালিকা, গ্রুপ ব্যান ও আনব্যান ম্যানেজমেন্ট"
    },
    category: "owner",
    guide: {
      bn: "gclist — সব গ্রুপের তালিকা\ngcbanlist — ব্যান করা গ্রুপের তালিকা\ngcban gclist / gcban gcbanlist"
    }
  },

  onStart: async function ({ api, event, args, message, threadsData, role, prefix, commandName }) {
    if (role < 2)
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🚫 এই কমান্ডটি শুধু বট 
ওনার ব্যবহার করতে পারবেন
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );

    // The aliases gclist and gcbanlist are also accepted as standalone commands.
    const firstWord = (event.body || "").trim().split(/\s+/)[0] || "";
    const invokedName = firstWord.startsWith(prefix)
      ? firstWord.slice(prefix.length).toLowerCase()
      : firstWord.toLowerCase();

    let action = args[0]?.toLowerCase();
    if (invokedName === "gclist" || invokedName === "gcbanlist")
      action = invokedName;
    if (action === "list") action = "gclist";
    if (action === "banned") action = "gcbanlist";

    if (!["gclist", "gcbanlist"].includes(action)) {
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 📌 ব্যবহার:
 📋 𝐠𝐜𝐥𝐢𝐬𝐭 — সব গ্রুপের নাম ও নম্বর দেখাবে
 ⛔ 𝐠𝐜𝐛𝐚𝐧𝐥𝐢𝐬𝐭 — ব্যান করা গ্রুপ দেখাবে
 🧭 𝐠𝐜𝐛𝐚𝐧 𝐠𝐜𝐥𝐢𝐬𝐭 / 𝐠𝐜𝐛𝐚𝐧 𝐠𝐜𝐛𝐚𝐧𝐥𝐢𝐬𝐭
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const allGroups = (await threadsData.getAll())
      .filter(group => group.isGroup === true)
      .sort((a, b) => getGroupName(a).localeCompare(getGroupName(b)));

    const groups = action === "gcbanlist"
      ? allGroups.filter(group => group.banned?.status === true)
      : allGroups;

    if (!groups.length) {
      return message.reply(
        action === "gcbanlist"
          ?
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ বর্তমানে কোনো 
» 🎀 গ্রুপ ব্যান করা নেই
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
          :
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ ডেটাবেজে কোনো 
» 🫶 গ্রুপ পাওয়া যায়নি
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    const listText = action === "gcbanlist"
      ? makeGroupList(groups, "𝐁𝐀𝐍𝐍𝐄𝐃 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓", "আনব্যান করতে শুধু নম্বর লিখে এই মেসেজে রিপ্লাই দিন")
      : makeGroupList(groups, "𝐀𝐋𝐋 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓", "ব্যান করতে: 𝐛𝐚𝐧 𝟑 লিখে এই মেসেজে রিপ্লাই দিন");

    const sent = await message.reply(listText);
    if (!sent?.messageID)
      return;

    global.GoatBot.onReply.set(sent.messageID, {
      commandName,
      author: String(event.senderID),
      threadID: String(event.threadID),
      listMessageID: sent.messageID,
      action: action === "gcbanlist" ? "unban" : "ban",
      groups: groups.map(group => ({
        threadID: String(group.threadID),
        threadName: getGroupName(group)
      })),
      used: []
    });
  },

  onReply: async function ({ api, event, Reply, message, threadsData }) {
    if (String(event.senderID) !== String(Reply.author))
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );

    if (String(event.threadID) !== String(Reply.threadID))
      return;

    const input = (event.body || "").trim();
    let selectedNumber;

    if (Reply.action === "ban") {
      const match = input.match(/^ban\s+(\d+)$/i);
      if (!match)
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ ব্যান করতে লিস্টে রিপ্লাই 
» 😣 দিয়ে এভাবে লিখুন: 𝐛𝐚𝐧 𝟑
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      selectedNumber = Number(match[1]);
    }
    else {
      if (!/^\d+$/.test(input))
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ আনব্যান করতে শুধু
» 🤐 সিরিয়াল নম্বর লিখে 
» 🌚 রিপ্লাই দিন
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      selectedNumber = Number(input);
    }

    if (!Number.isInteger(selectedNumber) || selectedNumber < 1 || selectedNumber > Reply.groups.length)
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ এই নম্বরের কোনো 
» 🙃 গ্রুপ লিস্টে নেই
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );

    const selected = Reply.groups[selectedNumber - 1];
    if (Reply.used.includes(selectedNumber))
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ এই নম্বরটি আগে 
» 😝 ব্যবহার করা হয়েছে।
» 😳 অন্য একটি নম্বর দিন
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );

    const threadData = await threadsData.get(selected.threadID);
    if (!threadData)
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ গ্রুপের ডেটা পাওয়া যায়নি
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );

    let statusText;
    let noticeText;

    if (Reply.action === "ban") {
      if (threadData.banned?.status === true)
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ ${selected.threadName} 
» 🤧 গ্রুপটি আগেই ব্যান করা আছে
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );

      const time = getTime("DD/MM/YYYY HH:mm:ss");
      await threadsData.set(selected.threadID, {
        banned: {
          status: true,
          reason: BAN_REASON,
          date: time
        }
      });

      noticeText =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🚫 এই গ্রুপটি 𝐑𝐉_𝐒𝐈𝐘𝐀𝐌 
» 🎀 বট থেকে ব্যান করছেন
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      statusText = `» ✅ ব্যান সম্পন্ন: ${selected.threadName}`;
    }
    else {
      if (threadData.banned?.status !== true)
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ ${selected.threadName} 
» 😃 গ্রুপটি ব্যান করা নেই
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );

      await threadsData.set(selected.threadID, { banned: {} });
      noticeText =
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🕊️ এই গ্রুপের বট ব্যান
» 🤗 তুলে নেওয়া হয়েছে
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      statusText = `» ✅ আনব্যান সম্পন্ন: ${selected.threadName}`;
    }

    let noticeStatus = "";
    try {
      await api.sendMessage(noticeText, selected.threadID);
      noticeStatus = "» 📨 গ্রুপে নোটিশ পাঠানো হয়েছে";
    }
    catch (err) {
      noticeStatus = `» 🛠️ আনব্যান হয়েছে তবে গ্রুপে নোটিশ পাঠানো যায়নি: ${err.message}`;
    }

    Reply.used.push(selectedNumber);
    const remaining = LIST_LIMIT - Reply.used.length;

    if (Reply.used.length >= LIST_LIMIT) {
      global.GoatBot.onReply.delete(Reply.listMessageID);
      try {
        await api.unsendMessage(Reply.listMessageID);
      }
      catch (err) {
        console.error("GCban list auto-delete error:", err);
      }
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
${statusText}
${noticeStatus}
» 🗑️ ৩টি আলাদা নির্বাচন সম্পন্ন
» 🙄 লিস্ট  মুছে দেওয়া হয়েছে
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
${statusText}
${noticeStatus}
» 🎯 এই লিস্টে আরও ${remaining}টি 
» 🎁 আলাদা নির্বাচন করা যাবে
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    );
  }
};
