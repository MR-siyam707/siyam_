const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://honeysee-api.vqx.workers.dev";
const SONG_FALLBACK_API = "https://eryxenx.agi.bd/api/song";

// 🔐 SAFE WRAPPER (prevents clearLine / stderr crash issues)
function safeRun(fn) {
  try {
    return fn();
  } catch (e) {
    return null;
  }
}

async function downloadValidAudio(videoID, filePath) {
  const candidates = [
    {
      url: `${BASE_URL}/down?url=${videoID}&format=m4a`,
      isJsonEndpoint: false
    },
    {
      url: SONG_FALLBACK_API,
      params: { url: `https://www.youtube.com/watch?v=${videoID}` },
      isJsonEndpoint: true
    }
  ];

  let lastError = null;

  for (const candidate of candidates) {
    try {
      let streamUrl = candidate.url;
      let requestParams = candidate.params;

      if (candidate.isJsonEndpoint) {
        const infoRes = await axios.get(candidate.url, {
          params: requestParams,
          timeout: 60000,
          headers: { "User-Agent": "Mozilla/5.0" }
        });

        if (!infoRes.data?.success || !infoRes.data?.downloadUrl) {
          throw new Error(infoRes.data?.error || "Fallback API থেকে downloadUrl পাওয়া যায়নি");
        }
        streamUrl = infoRes.data.downloadUrl;
        requestParams = undefined;
      }

      const response = await axios({
        url: streamUrl,
        params: requestParams,
        method: "GET",
        responseType: "stream",
        timeout: 120000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        validateStatus: (status) => status >= 200 && status < 300,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
      });

      const contentType = (response.headers["content-type"] || "").toLowerCase();
      if (contentType.includes("application/json") || contentType.includes("text/html")) {
        throw new Error(`অডিওর বদলে ${contentType} এসেছে`);
      }

      await new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(filePath);
        let done = false;

        const fail = (err) => {
          if (done) return;
          done = true;
          safeRun(() => writer.destroy());
          safeRun(() => {
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          });
          reject(err);
        };

        response.data.on("error", fail);
        writer.on("error", fail);
        writer.on("close", () => {
          if (!done) {
            done = true;
            resolve();
          }
        });

        response.data.pipe(writer);
      });

      const stats = fs.statSync(filePath);
      if (!stats.size || stats.size < 1024) {
        safeRun(() => {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });
        throw new Error("ডাউনলোড হওয়া অডিও ফাইলটি খালি বা অসম্পূর্ণ");
      }

      return;
    } catch (err) {
      lastError = err;
      safeRun(() => {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });
    }
  }

  throw lastError || new Error("অডিও ডাউনলোড করা যায়নি");
}

module.exports = {
  config: {
    name: "song",
    version: "9.3.0",
    author: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: "Stable YouTube music downloader",
    prefix: true,
    category: "media",
    usages: "song <name/link>",
    cooldowns: 5
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID } = event;

    if (!args.length) {
      return api.sendMessage(
        "⚠️ গান নাম বা YouTube link দিন",
        threadID,
        messageID
      );
    }

    const query = args.join(" ").trim();
    let videoID = "";
    let loading = null;
    let filePath = null;

    try {
      if (query.includes("youtu")) {
        const match = query.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/);
        if (match && match[1]) {
          videoID = match[1];
        }
      }

      if (!videoID) {
        const searchRes = await axios.get(
          `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
          {
            headers: { "User-Agent": "Mozilla/5.0" },
            timeout: 20000
          }
        );

        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map((m) => m[1]))];

        if (!videoIDs.length) {
          return api.sendMessage(
            "❌ গান পাওয়া যায়নি",
            threadID,
            messageID
          );
        }
        videoID = videoIDs[0];
      }

      api.setMessageReaction("⏳", messageID, () => {}, true);

      loading = await api.sendMessage(
        "🎧 Downloading...",
        threadID
      );

      const cacheDir = path.join(__dirname, "cache");
      if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
      }

      filePath = path.join(
        cacheDir,
        `song_${Date.now()}_${Math.floor(Math.random() * 1e4)}.m4a`
      );

      await downloadValidAudio(videoID, filePath);

      const ytLink = `https://www.youtube.com/watch?v=${videoID}`;
      const title = query;

      await new Promise((resolve, reject) => {
        api.sendMessage(
          {
            body:
`🎵 SONG DOWNLOADED

📌 Title: ${title}
🔗 Link: ${ytLink}
👑 𝗢𝗪𝗡𝗘𝗥 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑`,
            attachment: fs.createReadStream(filePath)
          },
          threadID,
          (err) => {
            safeRun(() => {
              if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });

            if (err) {
              return reject(err);
            }
            resolve();
          },
          messageID
        );
      });

      if (loading?.messageID) {
        safeRun(() => api.unsendMessage(loading.messageID));
      }
      api.setMessageReaction("✅", messageID, () => {}, true);
    } catch (err) {
      console.log("Song Error:", err);

      if (filePath) {
        safeRun(() => {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });
      }

      if (loading?.messageID) {
        safeRun(() => api.unsendMessage(loading.messageID));
      }

      api.setMessageReaction("❌", messageID, () => {}, true);

      return api.sendMessage(
        "❌সমস্যা হয়েছে 🚨বস সিয়াম এর ইনবক্সে নক দাও🌚\nt.me/ri_siyam",
        threadID,
        messageID
      );
    }
  },

  run: async function (data) {
    return module.exports.onStart(data);
  }
};
