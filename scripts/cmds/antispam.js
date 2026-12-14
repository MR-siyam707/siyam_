const fs = require("fs-extra");
const path = require("path");

const dataPath = path.join(__dirname, "cache", "antispam_data.json");


const hitMap = new Map();

function loadConfig() {
  fs.ensureFileSync(dataPath);
  try {
    const raw = fs.readFileSync(dataPath, "utf8").trim();
    if (!raw) {
      const defaults = {
        enabled: true,
        windowSec: 10,      
        maxHits: 6,        
        blockSec: 60,       
        blockedUsers: {}    
      };
      fs.writeFileSync(dataPath, JSON.stringify(defaults, null, 2));
      return defaults;
    }
    return JSON.parse(raw);
  } catch (err) {
    return {
      enabled: true,
      windowSec: 10,
      maxHits: 6,
      blockSec: 60,
      blockedUsers: {}
    };
  }
}

function saveConfig(cfg) {
  fs.ensureFileSync(dataPath);
  fs.writeFileSync(dataPath, JSON.stringify(cfg, null, 2));
}

function formatDuration(ms) {
  const sec = Math.max(1, Math.ceil(ms / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

module.exports = {
  config: {
    name: "antispam",
    aliases: ["as", "ratelimit"],
    version: "1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 3,
    role: 2, 
    shortDescription: {
      en: "System anti-spam & rate-limit controller",
      bn: "সিস্টেম অ্যান্টি-স্প্যাম ও রেট-লিমিট কন্ট্রোলার"
    },
    longDescription: {
      en: "Controls command rate-limiting, temporary user blocks, and anti-spam status",
      bn: "কমান্ড স্প্যাম নিয়ন্ত্রণ, টেম্পোরারি ব্লক এবং অ্যান্টি-স্প্যাম স্ট্যাটাস পরিচালনা করে"
    },
    category: "system",
    guide: {
      en: `{pn} status — show anti-spam status & blocked users
{pn} on | off — enable or disable anti-spam
{pn} set <maxHits> <windowSec> <blockSec> — update limits
{pn} block <uid|reply|mention> [seconds] — temp block user
{pn} unblock <uid|reply|mention|all> — lift temp block`,
      bn: `{pn} status — স্ট্যাটাস ও ব্লকড ইউজার লিস্ট দেখুন
{pn} on | off — চালু বা বন্ধ করুন
{pn} set <maxHits> <windowSec> <blockSec> — লিমিট সেট করুন
{pn} block <uid|reply|mention> [seconds] — টেম্পোরারি ব্লক করুন
{pn} unblock <uid|reply|mention|all> — ব্লক তুলে নিন`
    }
  },

  
  onChat: async function ({ event, message }) {
    if (!event.body) return;

    const cfg = loadConfig();
    if (!cfg.enabled) return;

    const senderID = String(event.senderID);
    const now = Date.now();

    
    for (const [uid, info] of Object.entries(cfg.blockedUsers)) {
      if (info.until <= now) {
        delete cfg.blockedUsers[uid];
      }
    }

    
    if (cfg.blockedUsers[senderID] && cfg.blockedUsers[senderID].until > now) {
      const rem = formatDuration(cfg.blockedUsers[senderID].until - now);
      if (!cfg.blockedUsers[senderID].notified || now - cfg.blockedUsers[senderID].notified > 15000) {
        cfg.blockedUsers[senderID].notified = now;
        saveConfig(cfg);
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🛡️ 𝐀𝐍𝐓𝐈-𝐒𝐏𝐀𝐌 𝐋𝐎𝐂𝐊
» ⚠️ আপনি স্প্যাম-লক 
» 🔓 অবস্থায় আছেন।
» ⏳ 𝐑𝐞𝐦𝐚𝐢𝐧𝐢𝐧𝐠 𝐓𝐢𝐦𝐞: ${rem}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }
      return;
    }

    
    const prefix = global.GoatBot?.config?.prefix || "/";
    const text = event.body.trim();
    if (!text.startsWith(prefix)) return;

    const windowMs = cfg.windowSec * 1000;
    const prevHits = hitMap.get(senderID) || [];
    const activeHits = prevHits.filter((ts) => now - ts <= windowMs);
    activeHits.push(now);
    hitMap.set(senderID, activeHits);

    if (activeHits.length > cfg.maxHits) {
      hitMap.set(senderID, []);
      const until = now + cfg.blockSec * 1000;
      cfg.blockedUsers[senderID] = {
        until,
        count: (cfg.blockedUsers[senderID]?.count || 0) + 1,
        reason: "Command flooding",
        notified: now
      };
      saveConfig(cfg);

      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🚨 𝐀𝐍𝐓𝐈-𝐒𝐏𝐀𝐌 
» 🎁 𝐓𝐑𝐈𝐆𝐆𝐄𝐑𝐄𝐃
» 👤 𝐔𝐬𝐞𝐫 𝐈𝐃 : ${senderID}
» ⚡ 𝐋𝐢𝐦𝐢𝐭   : ${cfg.maxHits} 𝐜𝐦𝐝𝐬 / ${cfg.windowSec}𝐬
» 🔒 𝐓𝐞𝐦𝐩 𝐋𝐨𝐜𝐤: ${cfg.blockSec}𝐬
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    saveConfig(cfg);
  },

  onStart: async function ({ args, event, message }) {
    const cfg = loadConfig();
    const now = Date.now();

    for (const [uid, info] of Object.entries(cfg.blockedUsers)) {
      if (info.until <= now) {
        delete cfg.blockedUsers[uid];
      }
    }
    saveConfig(cfg);

    const sub = (args[0] || "status").toLowerCase();

    const resolveTargetUid = (argVal) => {
      if (event.messageReply?.senderID) return String(event.messageReply.senderID);
      if (event.mentions && Object.keys(event.mentions).length > 0) {
        return String(Object.keys(event.mentions)[0]);
      }
      if (argVal && /^\d+$/.test(argVal)) return String(argVal);
      return null;
    };

    if (sub === "on" || sub === "off") {
      cfg.enabled = sub === "on";
      saveConfig(cfg);
      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🛡️ 𝐀𝐍𝐓𝐈-𝐒𝐏𝐀𝐌 𝐒𝐘𝐒𝐓𝐄𝐌
» ⚙️ 𝐒𝐭𝐚𝐭𝐮𝐬: ${cfg.enabled ? "𝐄𝐍𝐀𝐁𝐋𝐄𝐃 ✅" : "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃 ❌"}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    if (sub === "set") {
      const maxHits = parseInt(args[1], 10);
      const windowSec = parseInt(args[2], 10);
      const blockSec = parseInt(args[3], 10);

      if (!maxHits || !windowSec || !blockSec || maxHits < 1 || windowSec < 1 || blockSec < 5) {
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐈𝐍𝐕𝐀𝐋𝐈𝐃 𝐅𝐎𝐑𝐌𝐀𝐓
» ⚠️ সঠিক নিয়ম:
» 🤧 𝐚𝐧𝐭𝐢𝐬𝐩𝐚𝐦 𝐬𝐞𝐭 𝐦𝐚𝐱𝐇𝐢𝐭𝐬 
» 😀 𝐰𝐢𝐧𝐝𝐨𝐰𝐒𝐞𝐜 𝐛𝐥𝐨𝐜𝐤𝐒𝐞𝐜
» 📌 উদাহরণ: 
» 😣 𝐚𝐧𝐭𝐢𝐬𝐩𝐚𝐦 𝐬𝐞𝐭 6 10 60
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      cfg.maxHits = maxHits;
      cfg.windowSec = windowSec;
      cfg.blockSec = blockSec;
      saveConfig(cfg);

      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚙️ 𝐀𝐍𝐓𝐈-𝐒𝐏𝐀𝐌 𝐔𝐏𝐃𝐀𝐓𝐄𝐃 
» 📊 𝐌𝐚𝐱 𝐇𝐢𝐭𝐬 : ${maxHits} 𝐜𝐦𝐝𝐬
» ⏱️ 𝐖𝐢𝐧𝐝𝐨𝐰   : ${windowSec}𝐬
» 🔒 𝐁𝐥𝐨𝐜𝐤    : ${blockSec}𝐬
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    if (sub === "block") {
      const targetUid = resolveTargetUid(args[1]);
      if (!targetUid) {
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐌𝐈𝐒𝐒𝐈𝐍𝐆 𝐓𝐀𝐑𝐆𝐄𝐓
» ⚠️ 𝐔𝐈𝐃 দিন কাউকে মেনশন 
» 🎀 করুন বা রিপ্লাই দিন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }
      const secArg = parseInt(args[2], 10) || parseInt(args[1], 10);
      const sec = secArg && secArg >= 5 && !/^\d{6,}$/.test(String(secArg)) ? secArg : cfg.blockSec;

      cfg.blockedUsers[targetUid] = {
        until: now + sec * 1000,
        count: (cfg.blockedUsers[targetUid]?.count || 0) + 1,
        reason: "Manual admin lock",
        notified: 0
      };
      saveConfig(cfg);

      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🔒 𝐔𝐒𝐄𝐑 𝐓𝐄𝐌𝐏-𝐁𝐋𝐎𝐂𝐊𝐄𝐃 
» 👤 𝐔𝐈𝐃 : ${targetUid}
» ⏳ 𝐃𝐮𝐫𝐚𝐭𝐢𝐨𝐧 : ${sec}𝐬
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

    if (sub === "unblock") {
      if (args[1] && args[1].toLowerCase() === "all") {
        cfg.blockedUsers = {};
        hitMap.clear();
        saveConfig(cfg);
        return message.reply(
`» 🔓 𝐒𝐘𝐒𝐓𝐄𝐌 𝐑𝐄𝐒𝐄𝐓 🔓
───────────────
» 🔓 সব স্প্যাম-লক ও হিট 
» ⭕ কাউন্টার রিসেট করা হয়েছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      const targetUid = resolveTargetUid(args[1]);
      if (!targetUid || !cfg.blockedUsers[targetUid]) {
        return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚠️ 𝐍𝐎𝐓 𝐋𝐎𝐂𝐊𝐄𝐃 
» ⚠️ ওই 𝐔𝐈𝐃 বর্তমানে 
» 🎀 স্প্যাম-লক অবস্থায় নেই।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        );
      }

      delete cfg.blockedUsers[targetUid];
      hitMap.delete(targetUid);
      saveConfig(cfg);

      return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🔓 𝐔𝐒𝐄𝐑 𝐔𝐍𝐁𝐋𝐎𝐂𝐊𝐄𝐃
» 🔓 𝐔𝐈𝐃 ${targetUid} 
» ✅ এর স্প্যাম-লক 
» 🔓 তুলে নেওয়া হয়েছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
      );
    }

  
    const blockedEntries = Object.entries(cfg.blockedUsers);
    const blockedText = blockedEntries.length
      ? blockedEntries
          .map(([uid, info]) => `• ${uid} (${formatDuration(info.until - now)} 𝐥𝐞𝐟𝐭)`)
          .join("\n")
      : "• কোনো ইউজার লকড নেই";

    return message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
🛡️ 𝐀𝐍𝐓𝐈-𝐒𝐏𝐀𝐌 𝐒𝐘𝐒𝐓𝐄𝐌 𝐒𝐓𝐀𝐓𝐔𝐒
🔘 𝐒𝐭𝐚𝐭𝐮𝐬 : ${cfg.enabled ? "𝐀𝐂𝐓𝐈𝐕𝐄 ✅" : "𝐎𝐅𝐅 ❌"}
⚡ 𝐑𝐚𝐭𝐞 : ${cfg.maxHits} 𝐜𝐦𝐝𝐬 / ${cfg.windowSec}𝐬
🔒 𝐋𝐨𝐜𝐤 𝐓𝐢𝐦𝐞: ${cfg.blockSec}𝐬

🚫 𝐀𝐜𝐭𝐢𝐯𝐞 𝐋𝐨𝐜𝐤𝐬 (${blockedEntries.length}):
${blockedText}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    );
  }
};
