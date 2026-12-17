const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const CACHE_DIR = path.join(__dirname, "cache", "gok");
fs.ensureDirSync(CACHE_DIR);

const MEDIA_LINKS = [
  "https://files.catbox.moe/mslh6o.mp4",
  "https://files.catbox.moe/4gxsv5.mp4",
  "https://files.catbox.moe/87l3sr.mp4",
  "https://files.catbox.moe/3bwg8t.mp4",
  "https://files.catbox.moe/7inhxp.mp4",
  "https://files.catbox.moe/o5exmv.mp4",
  "https://files.catbox.moe/isirrv.mp4",
  "https://files.catbox.moe/948ocd.mp4",
  "https://files.catbox.moe/58pxep.mp4",
  "https://files.catbox.moe/1jjx82.mp4"
];

const sessions = new Map();
const MAX_SESSIONS = 500;

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function createSession(lastUrl = null) {
  const pool = shuffle(MEDIA_LINKS);
  if (lastUrl && pool.length > 1 && pool[pool.length - 1] === lastUrl) {
    const idx = pool.findIndex(item => item !== lastUrl);
    if (idx !== -1) {
      [pool[idx], pool[pool.length - 1]] = [pool[pool.length - 1], pool[idx]];
    }
  }
  return { remaining: pool, lastUrl };
}

function takeNextLink(session) {
  if (!session.remaining.length) {
    session.remaining = createSession(session.lastUrl).remaining;
  }
  const url = session.remaining.pop();
  session.lastUrl = url;
  return url;
}

function rememberSession(messageId, session) {
  if (!messageId) return;
  sessions.set(String(messageId), session);
  while (sessions.size > MAX_SESSIONS) {
    sessions.delete(sessions.keys().next().value);
  }
}

async function sendGokMedia({ message, session = null }) {
  let loadingMsg = null;
  let filePath = null;
  const activeSession = session || createSession();

  try {
    loadingMsg = await message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⏳ 𝐋𝐎𝐀𝐃𝐈𝐍𝐆-𝐌𝐄𝐃𝐈𝐀
» 🎬 -𝐏𝐑𝐄𝐏𝐀𝐑𝐈𝐍𝐆-𝐕𝐈𝐃𝐄𝐎
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    ).catch(() => null);

    const selectedLink = takeNextLink(activeSession);
    const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${path.basename(selectedLink)}`;
    filePath = path.join(CACHE_DIR, fileName);

    const response = await axios.get(selectedLink, {
      responseType: "stream",
      timeout: 60000,
      headers: { "User-Agent": "Mozilla/5.0" }
    });

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
      response.data.on("error", reject);
    });

    const sent = await message.reply({
      body:
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🎭 𝐒𝐈𝐘𝐀𝐌-𝐂𝐘𝐁𝐄𝐑
» 🛡️ -𝐒𝐄𝐂𝐔𝐑𝐈𝐓𝐘
» ⏭️ -𝐑𝐄𝐏𝐋𝐘-𝐍𝐄𝐗𝐓
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
      attachment: fs.createReadStream(filePath)
    });

    if (sent?.messageID) {
      rememberSession(sent.messageID, activeSession);
      if (global.GoatBot?.onReply) {
        global.GoatBot.onReply.set(String(sent.messageID), {
          commandName: "gok",
          messageID: sent.messageID,
          author: sent.senderID || null
        });
      }
    }

    return sent;
  } catch (err) {
    console.error("[GOK] Error:", err.message);
    await message.reply(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐌𝐄𝐃𝐈𝐀-𝐄𝐑𝐑𝐎𝐑
» 🔁 -𝐓𝐑𝐘-𝐀𝐆𝐀𝐈𝐍
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
    ).catch(() => {});
    return null;
  } finally {
    if (loadingMsg?.messageID && message?.unsend) {
      message.unsend(loadingMsg.messageID).catch(() => {});
    }
    if (filePath) {
      setTimeout(() => {
        fs.remove(filePath).catch(() => {});
      }, 5000);
    }
  }
}

module.exports = {
  config: {
    name: "gok",
    version: "1.3",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "sarcasm",
      bn: "acs কমেন্ট বা gok কমান্ডে র‍্যান্ডম ভিডিও রিপ্লাই দেয়"
    },
    longDescription: {
      en: "Responds with random media when someone says 'acs' or runs gok, and supports replying 'next' for another video",
      bn: "কেউ acs লিখলে বা gok কমান্ড দিলে ভিডিও পাঠায় এবং ভিডিওতে রিপ্লাই করে next লিখলে পরের ভিডিও দেয়"
    },
    category: "reply"
  },

  onStart: async function ({ message }) {
    return sendGokMedia({ message, session: createSession() });
  },

  onReply: async function ({ message, event, Reply }) {
    try {
      const body = String(event?.body || "").trim().toLowerCase();
      if (body !== "next") return;

      const quotedMessageId = String(event?.messageReply?.messageID || Reply?.messageID || "");
      const existingSession = sessions.get(quotedMessageId) || createSession();

      return sendGokMedia({ message, session: existingSession });
    } catch (err) {
      console.error("[GOK] onReply failed:", err.message);
    }
  },

  onChat: async function ({ event, message }) {
    try {
      const body = String(event?.body || "").trim().toLowerCase();
      if (!body) return;

      const isExactOrWordMatch =
        body === "acs" || /(^|\s|[^\p{L}\p{N}_])acs($|\s|[^\p{L}\p{N}_])/u.test(body);

      if (!isExactOrWordMatch) return;

      return sendGokMedia({ message, session: createSession() });
    } catch (err) {
      console.error("[GOK] onChat failed:", err.message);
    }
  }
};
