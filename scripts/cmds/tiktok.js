const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const API = "https://eryxenx.agi.bd/api/tiktoksearch?keyword=";
const DL_API = "https://eryxenx.agi.bd/api/alldl?url=";
const CACHE = path.join(__dirname, "tiktok_cache");
const LINE = "───────────────";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  Referer: "https://www.tiktok.com/"
};

function box(content) {
  return `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n${LINE}\n${content}\n${LINE}\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

function react(api, emoji, messageID) {
  if (!messageID) return;
  try {
    api.setMessageReaction(emoji, messageID, () => {}, true);
  } catch (_) {}
}

async function stream(url) {
  const res = await axios({
    url,
    responseType: "stream",
    timeout: 180000,
    headers: HEADERS
  });
  return res.data;
}

async function saveTo(file, url, headers) {
  const res = await axios({
    url,
    responseType: "stream",
    timeout: 300000,
    headers,
    maxRedirects: 5
  });

  const w = fs.createWriteStream(file);
  res.data.pipe(w);

  await new Promise((resolve, reject) => {
    w.on("finish", resolve);
    w.on("error", reject);
    res.data.on("error", reject);
  });

  const size = fs.statSync(file).size;
  if (size < 50 * 1024) {
    fs.unlinkSync(file);
    throw new Error("File too small: " + size + " bytes");
  }
}

async function downloadVideo(video, file) {
  const pageUrl = `https://www.tiktok.com/@${video.author.unique_id}/video/${video.id}`;

  const attempts = [
    () => saveTo(file, video.videoUrl, HEADERS),
    () => saveTo(file, video.videoUrl, {}),
    () => saveTo(file, video.wmVideoUrl, HEADERS),
    () => saveTo(file, DL_API + encodeURIComponent(pageUrl), {})
  ];

  let lastErr = null;
  for (const run of attempts) {
    try {
      await run();
      return;
    } catch (e) {
      lastErr = e;
      console.error(
        "[tiktok] download attempt failed:",
        e.response ? "HTTP " + e.response.status : e.message
      );
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch (_) {}
    }
  }
  throw lastErr || new Error("All download attempts failed");
}

module.exports = {
  config: {
    name: "tiktok",
    aliases: ["tt"],
    version: "3.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    countDown: 5,
    category: "media",
    description: {
      en: "Search & download TikTok video"
    },
    guide: {
      en: "{pn} <keyword>"
    }
  },

  onStart: async function ({ api, event, args, commandName }) {
    const query = args.join(" ");
    if (!query) {
      return api.sendMessage(
        box("❌ অনুগ্রহ করে একটি কিওয়ার্ড দিন।\n📌 উদাহরণ: tiktok funny cat"),
        event.threadID,
        event.messageID
      );
    }

    react(api, "⏳", event.messageID);

    try {
      const res = await axios.get(API + encodeURIComponent(query) + "&count=6", {
        timeout: 60000
      });

      const list = res.data && res.data.status ? res.data.results : [];
      const results = (list || []).slice(0, 6);

      if (!results.length) {
        react(api, "❌", event.messageID);
        return api.sendMessage(box("❌ কোনো ভিডিও পাওয়া যায়নি।"), event.threadID);
      }

      let listBody = `🎵 TikTok Search: ${query}\n\n`;
      const imgs = [];

      results.forEach((v, i) => {
        const cleanTitle = (v.title || "No title").replace(/\s+/g, " ").trim().slice(0, 55);
        listBody += `${i + 1}. ${cleanTitle}\n\n`;
        if (v.cover) imgs.push(stream(v.cover).catch(() => null));
      });

      listBody += `📥 ডাউনলোড করতে নাম্বার দিয়ে রিপ্লাই করুন (1-${results.length})`;

      const atts = (await Promise.all(imgs)).filter(Boolean);

      api.sendMessage(
        { body: box(listBody.trim()), attachment: atts },
        event.threadID,
        (err, info) => {
          if (err) {
            react(api, "❌", event.messageID);
            return;
          }

          react(api, "🎵", event.messageID);

          global.GoatBot.onReply.set(info.messageID, {
            commandName,
            author: event.senderID,
            messageID: info.messageID,
            results
          });
        }
      );
    } catch (e) {
      console.error("[tiktok] search failed:", e.message);
      react(api, "❌", event.messageID);
      api.sendMessage(box("❌ API সমস্যা। অনুগ্রহ করে পরে আবার চেষ্টা করুন।"), event.threadID);
    }
  },

  onReply: async function ({ api, event, Reply }) {
    const choose = parseInt(event.body);
    if (isNaN(choose)) return;

    const { results, messageID } = Reply;
    if (choose < 1 || choose > results.length) {
      return api.sendMessage(
        box(`❌ ভুল নাম্বার। 1 থেকে ${results.length} এর মধ্যে দিন।`),
        event.threadID,
        event.messageID
      );
    }

    const video = results[choose - 1];
    await fs.ensureDir(CACHE);

    const title = (video.title || "TikTok Video").replace(/\s+/g, " ").trim();
    const name = title.slice(0, 25).replace(/[^a-z0-9]/gi, "_") || "video";
    const file = path.join(CACHE, `${Date.now()}_${name}.mp4`);

    react(api, "⏳", event.messageID);

    try {
      await downloadVideo(video, file);

      api.sendMessage(
        {
          body: box("🎬 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍"),
          attachment: fs.createReadStream(file)
        },
        event.threadID,
        async (err) => {
          try {
            fs.unlinkSync(file);
          } catch (_) {}

          if (err) {
            react(api, "❌", event.messageID);
            return;
          }

          react(api, "✅", event.messageID);

          try {
            if (messageID) await api.unsendMessage(messageID);
          } catch (_) {}
        }
      );
    } catch (e) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch (_) {}
      react(api, "❌", event.messageID);
      api.sendMessage(box("❌ ডাউনলোড ব্যর্থ হয়েছে। আবার চেষ্টা করুন।"), event.threadID);
    }
  }
};
