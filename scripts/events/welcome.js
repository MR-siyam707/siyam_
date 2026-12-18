const { getTime } = global.utils;
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage, registerFont } = require("canvas");

if (!global.temp.welcomeEvent)
    global.temp.welcomeEvent = {};

const CREDIT_NAME = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const FONT_FAMILY = "WelcomeFont";

// Optional local .ttf paths (if present, registerFont fixes Bengali/Unicode in canvas)
const FONT_CANDIDATES = [
    path.join(__dirname, "..", "assets", "fonts", "NotoSansBengali-Bold.ttf"),
    path.join(__dirname, "..", "assets", "fonts", "NotoSansBengali-Regular.ttf"),
    "/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
];

let registeredAnyFont = false;
for (const fp of FONT_CANDIDATES) {
    try {
        if (fs.existsSync(fp)) {
            const weight = fp.toLowerCase().includes("bold") ? "bold" : "normal";
            registerFont(fp, { family: FONT_FAMILY, weight });
            registeredAnyFont = true;
        }
    } catch (_) {}
}

const FONT = registeredAnyFont
    ? `"${FONT_FAMILY}", "Noto Sans Bengali", "Noto Sans", "DejaVu Sans", sans-serif`
    : '"Noto Sans Bengali", "Noto Sans", "Segoe UI", Arial, sans-serif';

const THEME = {
    cyan: "#00f0ff",
    pink: "#ff3bd4",
    purple: "#8b7bff",
    mint: "#38f9a8"
};

function rgba(hex, alpha) {
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
}

function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function cleanText(val, fallback = "Member") {
    if (!val) return fallback;
    const t = String(val)
        .replace(/[\uFFFD\u200B-\u200F\uFE00-\uFE0F]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    return t || fallback;
}

function setFont(ctx, size, weight = "bold") {
    ctx.font = `${weight} ${size}px ${FONT}`;
}

function fitText(ctx, text, maxWidth, size, weight = "bold", minSize = 20) {
    let s = size;
    setFont(ctx, s, weight);
    while (ctx.measureText(text).width > maxWidth && s > minSize) {
        s -= 1;
        setFont(ctx, s, weight);
    }
    if (ctx.measureText(text).width > maxWidth) {
        let t = text;
        while (t.length > 1 && ctx.measureText(t + "...").width > maxWidth) t = t.slice(0, -1);
        return t + "...";
    }
    return text;
}

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function hexCardPath(ctx, x, y, w, h, cut = 34) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
}

function drawCoverImage(ctx, img, w, h) {
    if (!img) return;
    const scale = Math.max(w / img.width, h / img.height);
    const iw = img.width * scale;
    const ih = img.height * scale;
    ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}

async function fetchImage(url) {
    if (!url) return null;
    try {
        const res = await axios.get(url, {
            responseType: "arraybuffer",
            headers: { "User-Agent": "Mozilla/5.0" },
            timeout: 15000
        });
        return await loadImage(Buffer.from(res.data));
    } catch (_) {
        return null;
    }
}

function drawCircleAvatar(ctx, img, x, y, r, ringColor) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(8, 12, 24, 0.65)";
    ctx.fill();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
        const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        ctx.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    } else {
        ctx.fillStyle = "#161b33";
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
}

function drawReadableText(ctx, text, x, y, color, size, maxW, align = "center", weight = "bold") {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const fitted = fitText(ctx, text, maxW, size, weight, 22);
    // Dark backing stroke + shadow so text never blends into glass/photo
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(4, Math.floor(size * 0.12));
    ctx.strokeStyle = "rgba(5, 8, 18, 0.92)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12;
    ctx.strokeText(fitted, x, y);
    ctx.fillStyle = color;
    ctx.fillText(fitted, x, y);
    ctx.restore();
}

function drawGlassBox(ctx, x, y, w, h, borderColor, useHex = false) {
    ctx.save();
    if (useHex) hexCardPath(ctx, x, y, w, h, 24);
    else roundRectPath(ctx, x, y, w, h, 18);

    // Stronger dark glass tint for readability over bright photos
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, "rgba(10, 14, 28, 0.72)");
    g.addColorStop(1, "rgba(18, 22, 42, 0.82)");
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
}

async function createWelcomeCard(d) {
    const W = 1600;
    const H = 900;
    const design = typeof d.design === "number" ? d.design % 2 : Math.floor(Math.random() * 2);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    const userName = cleanText(d.userName, "Member");
    const adderName = cleanText(d.adderName, "Unknown");

    // Background: user's profile picture with readability scrim
    ctx.save();
    if (d.userImg) {
        const scale = Math.max(W / d.userImg.width, H / d.userImg.height) * 1.06;
        const iw = d.userImg.width * scale;
        const ih = d.userImg.height * scale;
        ctx.filter = "blur(10px) brightness(0.62)";
        ctx.drawImage(d.userImg, (W - iw) / 2, (H - ih) / 2, iw, ih);
        ctx.filter = "none";
    } else {
        ctx.fillStyle = "#090c18";
        ctx.fillRect(0, 0, W, H);
    }

    const overlay = ctx.createLinearGradient(0, 0, W, H);
    overlay.addColorStop(0, design === 0 ? "rgba(10, 14, 26, 0.45)" : "rgba(6, 20, 34, 0.58)");
    overlay.addColorStop(1, design === 0 ? "rgba(16, 12, 28, 0.55)" : "rgba(26, 8, 30, 0.64)");
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    if (design === 0) {
        // Design A (Ref 1000006950_2.jpg style: 3-column frosted hex glass, NO group name)
        drawGlassBox(ctx, 70, 65, 340, 755, "rgba(255,255,255,0.45)", true);
        drawCircleAvatar(ctx, d.userImg, 240, 225, 92, THEME.cyan);
        drawReadableText(ctx, "NEW MEMBER", 240, 360, THEME.cyan, 26, 290);
        drawReadableText(ctx, userName, 240, 425, "#ffffff", 40, 300);
        drawReadableText(ctx, "MEMBERS", 240, 565, THEME.mint, 28, 290);
        drawReadableText(ctx, String(d.memberCount), 240, 645, "#ffffff", 74, 290);

        drawCircleAvatar(ctx, d.userImg, W / 2, 185, 108, THEME.pink);
        drawReadableText(ctx, "WELCOME", W / 2, 375, "#ffffff", 104, 820);
        drawReadableText(ctx, "WELCOME  TO  OUR  GROUP", W / 2, 475, THEME.cyan, 34, 820);

        drawGlassBox(ctx, 445, 535, 225, 130, THEME.cyan, true);
        drawReadableText(ctx, "MEMBER RANK", 557, 572, THEME.cyan, 20, 195);
        drawReadableText(ctx, ordinal(d.memberCount), 557, 622, "#ffffff", 34, 195);

        drawGlassBox(ctx, 687, 535, 226, 130, THEME.pink, true);
        drawReadableText(ctx, "JOINED ON", 800, 572, THEME.pink, 20, 195);
        drawReadableText(ctx, d.dateStr, 800, 622, "#ffffff", 30, 195);

        drawGlassBox(ctx, 930, 535, 225, 130, THEME.mint, true);
        drawReadableText(ctx, "TIME", 1042, 572, THEME.mint, 20, 195);
        drawReadableText(ctx, d.timeStr, 1042, 622, "#ffffff", 30, 195);

        drawGlassBox(ctx, 445, 692, 710, 86, "rgba(255,255,255,0.5)", true);
        drawReadableText(ctx, "WE'RE HAPPY TO HAVE YOU HERE", W / 2, 735, "#ffffff", 30, 660);

        drawGlassBox(ctx, 1190, 65, 340, 755, "rgba(255,255,255,0.45)", true);
        drawCircleAvatar(ctx, d.adderImg, 1360, 235, 104, THEME.pink);
        drawReadableText(ctx, "ADDED BY", 1360, 385, THEME.pink, 28, 295);
        drawReadableText(ctx, adderName, 1360, 455, "#ffffff", 40, 300);
        drawReadableText(ctx, "CREATED BY", 1360, 610, THEME.cyan, 24, 295);
        drawReadableText(ctx, CREDIT_NAME, 1360, 675, THEME.mint, 36, 300);
    } else {
        // Design B (Ref 1000006953.jpg neon frame + frosted glass panels, NO group name)
        roundRectPath(ctx, 32, 32, W - 64, H - 64, 26);
        ctx.strokeStyle = THEME.pink;
        ctx.lineWidth = 6;
        ctx.stroke();

        drawReadableText(ctx, "WELCOME", W / 2, 118, THEME.cyan, 92, 980);
        drawReadableText(ctx, `${ordinal(d.memberCount)} MEMBER  •  ${d.dateStr}  •  ${d.timeStr}`, W / 2, 192, THEME.mint, 30, 1150);

        drawGlassBox(ctx, 90, 250, 360, 470, THEME.cyan, false);
        drawCircleAvatar(ctx, d.userImg, 270, 415, 112, THEME.cyan);
        drawReadableText(ctx, "NEW MEMBER", 270, 565, THEME.cyan, 24, 310);
        drawReadableText(ctx, userName, 270, 635, "#ffffff", 40, 320);

        drawGlassBox(ctx, 495, 250, 610, 138, THEME.cyan, false);
        drawReadableText(ctx, "TOTAL MEMBERS", 535, 292, THEME.cyan, 24, 520, "left");
        drawReadableText(ctx, String(d.memberCount), 535, 345, "#ffffff", 52, 520, "left");

        drawGlassBox(ctx, 495, 416, 610, 148, THEME.pink, false);
        drawReadableText(ctx, "ADDED BY", 535, 458, THEME.pink, 24, 420, "left");
        drawReadableText(ctx, adderName, 535, 515, "#ffffff", 46, 420, "left");
        drawCircleAvatar(ctx, d.adderImg, 1038, 490, 48, THEME.pink);

        drawGlassBox(ctx, 495, 592, 610, 128, THEME.purple, false);
        drawReadableText(ctx, "JOINED ON", 535, 632, THEME.purple, 24, 520, "left");
        drawReadableText(ctx, `${d.dateStr}  |  ${d.timeStr}`, 535, 682, "#ffffff", 38, 520, "left");

        drawGlassBox(ctx, 1150, 250, 360, 470, THEME.pink, false);
        drawCircleAvatar(ctx, d.adderImg, 1330, 415, 112, THEME.pink);
        drawReadableText(ctx, "INVITED BY", 1330, 565, THEME.pink, 24, 310);
        drawReadableText(ctx, adderName, 1330, 635, "#ffffff", 40, 320);

        drawReadableText(ctx, `Created By ${CREDIT_NAME}`, W / 2, 818, "#ffffff", 36, 900);
    }

    return canvas.toBuffer("image/png");
}

async function getGroupInfo(api, threadID, threadData) {
    let info = null;
    try {
        info = await api.getThreadInfo(threadID);
    } catch (_) {}

    const fallbackCount = () => {
        const m = threadData && threadData.members;
        if (!m) return 1;
        const arr = Array.isArray(m) ? m : Object.values(m);
        return arr.filter((x) => x && x.inGroup !== false).length || 1;
    };

    return {
        name: (info && (info.threadName || info.name)) || (threadData && threadData.threadName) || "this group",
        memberCount: (info && info.participantIDs && info.participantIDs.length) || fallbackCount()
    };
}

async function sendCard(message, buffer, body, mentions) {
    const dir = path.join(__dirname, "..", "cache");
    await fs.ensureDir(dir);
    const filePath = path.join(dir, `welcome_${Date.now()}.png`);
    await fs.writeFile(filePath, buffer);

    const payload = { attachment: fs.createReadStream(filePath) };
    if (body) payload.body = body;
    if (mentions) payload.mentions = mentions;
    await message.send(payload);

    setTimeout(() => fs.remove(filePath).catch(() => {}), 10000);
}

module.exports = {
    config: {
        name: "welcome",
        version: "8.0",
        author: CREDIT_NAME,
        category: "events"
    },

    langs: {
        en: {
            defaultWelcomeMessage:
                "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n『 𓆩🥀𓆪 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𓆩🥀𓆪 』\n» ✅ 𝐌𝐄𝐌𝐁𝐄𝐑 : \n» 🥀𓆪 {new_member}\n» 💮 𝐀𝐃𝐃𝐄𝐃 𝐁𝐘 \n» 🥀𓆪 : {added_by}\n\n» 📅 𝐃𝐀𝐓𝐄 : {date}\n» 🕒 𝐓𝐈𝐌𝐄 : {time}\n» 🏘️ 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎\n» ♛ {group_name} ♛\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
        }
    },

    onStart: async ({ threadsData, message, event, api, getLang, usersData }) => {
        if (event.logMessageType !== "log:subscribe") return;

        const { threadID } = event;
        const addedParticipants = (event.logMessageData.addedParticipants || [])
            .filter((item) => item.userFbId != api.getCurrentUserID());
        if (addedParticipants.length === 0) return;

        if (!global.temp.welcomeEvent[threadID])
            global.temp.welcomeEvent[threadID] = { joinTimeout: null, dataAddedParticipants: [] };

        global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...addedParticipants);
        clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

        global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async function () {
            const threadData = await threadsData.get(threadID);
            if (threadData.settings.sendWelcomeMessage == false) {
                delete global.temp.welcomeEvent[threadID];
                return;
            }

            const queued = global.temp.welcomeEvent[threadID].dataAddedParticipants;
            const banned = threadData.data.banned_ban || [];
            const userNames = [];
            const mentions = [];

            for (const user of queued) {
                if (banned.some((b) => b.id == user.userFbId)) continue;
                const name = cleanText(user.fullName, "Member");
                userNames.push(name);
                mentions.push({ tag: name, id: user.userFbId });
            }

            if (userNames.length === 0) {
                delete global.temp.welcomeEvent[threadID];
                return;
            }

            const group = await getGroupInfo(api, threadID, threadData);
            const threadName = cleanText(group.name, "this group");
            const adderID = event.author;

            const [userAvatar, adderAvatar, adderNameRaw] = await Promise.all([
                usersData.getAvatarUrl(queued[0].userFbId),
                usersData.getAvatarUrl(adderID),
                usersData.getName(adderID)
            ]);

            const adderName = cleanText(adderNameRaw, "Unknown");
            const dateStr = getTime("DD/MM/YYYY");
            const timeStr = getTime("hh:mm A");

            let welcomeMessage = (threadData.data && threadData.data.welcomeMessage) || getLang("defaultWelcomeMessage");
            welcomeMessage = welcomeMessage
                .replace(/\{new_member\}|\{userNameTag\}|\{userName\}/g, userNames.join(", "))
                .replace(/\{added_by\}/g, adderName)
                .replace(/\{date\}/g, dateStr)
                .replace(/\{time\}/g, timeStr)
                .replace(/\{group_name\}|\{boxName\}|\{threadName\}/g, threadName);

            try {
                const [userImg, adderImg] = await Promise.all([
                    fetchImage(userAvatar),
                    fetchImage(adderAvatar)
                ]);

                // Alternate 0 and 1 across joins so both reference designs appear
                const lastDesign = global.temp.welcomeEvent[threadID].lastDesign ?? 1;
                const nextDesign = lastDesign === 0 ? 1 : 0;

                const buffer = await createWelcomeCard({
                    userImg,
                    adderImg,
                    userName: userNames.length > 1 ? `${userNames[0]} +${userNames.length - 1}` : userNames[0],
                    adderName,
                    memberCount: group.memberCount,
                    dateStr,
                    timeStr,
                    design: nextDesign
                });

                global.temp.welcomeEvent[threadID].lastDesign = nextDesign;
                await sendCard(message, buffer, welcomeMessage, mentions);
            } catch (error) {
                console.error("[WELCOME] Card creation error:", error);
                await message.send({ body: welcomeMessage, mentions });
            }

            delete global.temp.welcomeEvent[threadID];
        }, 400);
    }
};

module.exports.createWelcomeCard = createWelcomeCard;
