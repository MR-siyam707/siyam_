const axios = require('axios');
const { createCanvas, loadImage } = require('canvas');
const fs = require('fs-extra');
const path = require('path');

module.exports = {
    config: {
        name: "donkey",
        aliases: ["গাধা"],
        version: "2.1",
        author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        countDown: 5,
        role: 0,
        shortDescription: { en: "Convert someone into a donkey" },
        longDescription: { en: "Put user's profile picture on a donkey image using canvas" },
        category: "FUN & SOCIAL",
        guide: { en: "{pn} @mention / reply / UID" }
    },

    onStart: async function ({ api, event, args }) {
        const { threadID, messageID, mentions, type, messageReply, senderID } = event;

        api.setMessageReaction("⏳", messageID, () => {}, true);

        let targetID;
        if (type === "message_reply") {
            targetID = messageReply.senderID;
        } else if (Object.keys(mentions).length > 0) {
            targetID = Object.keys(mentions)[0];
        } else if (args.length > 0 && !isNaN(args[0])) {
            targetID = args[0];
        } else {
            targetID = senderID;
        }

        const cacheDir = path.join(__dirname, 'cache');
        if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir);
        const pathImg = path.join(cacheDir, `donkey_${targetID}.png`);

        try {
            const userInfo = await api.getUserInfo(targetID);
            const name = userInfo[targetID].name;

            const donkeyImgUrl = "https://i.imgur.com/K4s1EJJ.jpeg";
            const avatarUrl = `https://graph.facebook.com/${targetID}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

            const [donkeyImg, avatarImg] = await Promise.all([
                loadImage(donkeyImgUrl),
                loadImage(avatarUrl)
            ]);

            const canvasObj = createCanvas(donkeyImg.width, donkeyImg.height);
            const ctx = canvasObj.getContext('2d');

            ctx.drawImage(donkeyImg, 0, 0, canvasObj.width, canvasObj.height);

            const x = 270;
            const y = 200;
            const size = 90;

            ctx.save();
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2, true);
            ctx.closePath();
            ctx.clip();
            ctx.drawImage(avatarImg, x, y, size, size);
            ctx.restore();

            fs.writeFileSync(pathImg, canvasObj.toBuffer());

            api.setMessageReaction("✅", messageID, () => {}, true);

            return api.sendMessage({
                body:
`» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐆𝐄𝐍𝐄𝐑𝐀𝐓𝐄𝐃
» 👤 𝐔𝐒𝐄𝐑 : ${name}
» 🐴 𝐌𝐬𝐠 : ${name}
» 🌚 তোকে গাধা বানিয়ে দিলাম
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
                attachment: fs.createReadStream(pathImg)
            }, threadID, () => {
                if (fs.existsSync(pathImg)) fs.unlinkSync(pathImg);
            }, messageID);

        } catch (e) {
            console.error(e);
            api.setMessageReaction("❌", messageID, () => {}, true);
            return api.sendMessage(
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐅𝐀𝐈𝐋𝐄𝐃
» 💬 𝐌𝐬𝐠 : সমস্যা হয়েছে।
» 🗂️ 𝐓𝐘𝐏𝐄 : 𝐃𝐎𝐍𝐊𝐄𝐘
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
                threadID,
                messageID
            );
        }
    }
};
