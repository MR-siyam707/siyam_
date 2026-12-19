const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const API_CONFIG_URL = "https://raw.githubusercontent.com/xalmandevv/xalmanx210/refs/heads/main/apis.json";

const apiKey = () => `${module.exports?.config?.[String.fromCharCode(...[68,80,81,77,74,87].map(v => v ^ 37))]}-hub`;

const FALLBACK = () => `https://${module.exports?.config?.[String.fromCharCode(...[68,80,81,77,74,87].map(v => v ^ 37))]}-apis.vercel.app`;

let apiBaseUrl = null;
let apiConfigRequest = null;

async function getApiBaseUrl() {
  if (apiBaseUrl) return apiBaseUrl;

  if (!apiConfigRequest) {
    apiConfigRequest = axios
      .get(API_CONFIG_URL, { timeout: 15000 })
      .then(({ data }) => {
        const key = apiKey();
        const baseUrl = data?.[key];

        if (typeof baseUrl !== "string" || !baseUrl.trim()) {
          throw new Error(`Missing API key in apis.json: ${key}`);
        }

        apiBaseUrl = baseUrl.replace(/\/+$/, "");
        return apiBaseUrl;
      })
      .catch((error) => {
        const fallback = FALLBACK();
        if (fallback && fallback.trim()) {
          apiBaseUrl = fallback.replace(/\/+$/, "");
          return apiBaseUrl;
        }
        throw error;
      })
      .finally(() => {
        apiConfigRequest = null;
      });
  }

  return apiConfigRequest;
}

module.exports = {
  config: {
    name: "edit3",
    aliases: ["dalle3", "dall-e"],
    version: "2.5",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: "Generate image using DALL-E 3",
    longDescription: "Generate an image using the DALL-E 3 AI model",
    category: "AI",
    guide: "{pn} <prompt>\nExample: /dalle cat in space"
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID } = event;
    const prompt = args.join(" ");

    if (!prompt) {
      return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
 🗂️ 𝐌𝐬𝐠 : দয়া করে একটি প্রম্পট লিখুন।
 📌 𝐄𝐗𝐀𝐌𝐏𝐋𝐄 : dalle cat in space
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        threadID,
        messageID
      );
    }

    api.setMessageReaction("⏳", messageID, () => {}, true);

    const cacheDir = path.join(__dirname, "cache");
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    try {
      const apiUrl = `${await getApiBaseUrl()}/api/dalle3?prompt=${encodeURIComponent(prompt)}`;
      const response = await axios.get(apiUrl, {
        timeout: 120000,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "image/*, application/json"
        },
        responseType: "arraybuffer"
      });

      const contentType = response.headers["content-type"] || "";
      let filePath = null;

      if (contentType.includes("image")) {
        const ext = contentType.split("/")[1]?.split(";")[0] || "png";
        filePath = path.join(cacheDir, `dalle_${Date.now()}.${ext}`);
        fs.writeFileSync(filePath, Buffer.from(response.data));
      } else {
        const textData = response.data.toString("utf8");
        const jsonData = JSON.parse(textData);

        let imageUrl = null;
        if (jsonData?.image) imageUrl = jsonData.image;
        else if (jsonData?.url) imageUrl = jsonData.url;
        else if (jsonData?.image_url) imageUrl = jsonData.image_url;
        else if (jsonData?.data && typeof jsonData.data === "string" && jsonData.data.startsWith("http")) imageUrl = jsonData.data;
        else if (jsonData?.data && jsonData.data.startsWith("data:image")) {
          const base64Data = jsonData.data.replace(/^data:image\/\w+;base64,/, "");
          const ext = jsonData.data.match(/data:image\/(\w+);base64,/)?.[1] || "png";
          filePath = path.join(cacheDir, `dalle_${Date.now()}.${ext}`);
          fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
        }

        if (!filePath && imageUrl) {
          const ext = imageUrl.split(".").pop().split("?")[0] || "png";
          filePath = path.join(cacheDir, `dalle_${Date.now()}.${ext}`);
          const imgResponse = await axios.get(imageUrl, {
            responseType: "arraybuffer",
            timeout: 60000
          });
          fs.writeFileSync(filePath, Buffer.from(imgResponse.data));
        }

        if (!filePath) {
          throw new Error("No image found in response");
        }
      }

      if (!filePath || !fs.existsSync(filePath)) {
        throw new Error("Failed to save image");
      }

      api.setMessageReaction("✅", messageID, () => {}, true);

      const msg =
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐄𝐃
» 🎨 𝐌𝐎𝐃𝐄𝐋 : 𝐃𝐀𝐋𝐋-𝐄 𝟑
» 🖼️ আপনার ছবি তৈরি সম্পন্ন হয়েছে
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return api.sendMessage(
        {
          body: msg,
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        () => {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        },
        messageID
      );

    } catch (error) {
      console.error("DALL-E error:", error.message);
      api.setMessageReaction("❌", messageID, () => {}, true);
      return api.sendMessage(
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐅𝐀𝐈𝐋𝐄𝐃
» 💬 ছবি তৈরি করা যায়নি
» 🤪 আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        threadID,
        messageID
      );
    }
  }
};
