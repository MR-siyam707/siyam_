const { getTime } = global.utils;
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

if (!global.temp.welcomeEvent)
    global.temp.welcomeEvent = {};

const FONT = '"Noto Sans", "Noto Sans Arabic", "Noto Sans Bengali", "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const CREDIT_NAME = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

const THEME = {
    a: "#00f0ff",
    b: "#ff4fd8",
    c: "#8b7bff",
    d: "#38f9a8"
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

function sanitizeDisplayName(name) {
    if (!name) return "Member";
    // Remove invisible/broken variation selectors & replacement chars while keeping normal text
    let cleaned = String(name)
        .replace(/[\uFFFD\u200B-\u200F\uFE00-\uFE0F]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    // Normalize mathematical bold/italic/script Latin chars if needed
    cleaned = cleaned.normalize("NFKC").trim();
    return cleaned || "Member";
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
    } catch (e) {
        return null;
    }
}

function drawControlCenterBackground(ctx, w, h, bgImg, variant = 0) {
    ctx.save();
    if (bgImg) {
        const scale = Math.max(w / bgImg.width, h / bgImg.height) * 1.1;
        const iw = bgImg.width * scale;
        const ih = bgImg.height * scale;
        ctx.filter = "blur(16px) saturate(1.3) brightness(0.75)";
        ctx.drawImage(bgImg, (w - iw) / 2, (h - ih) / 2, iw, ih);
        ctx.filter = "none";

        ctx.globalAlpha = 0.24;
        drawCoverImage(ctx, bgImg, w, h);
        ctx.globalAlpha = 1;
    } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#0b1020");
        g.addColorStop(0.5, "#191c38");
        g.addColorStop(1, "#090c18");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
    }

    const tint = ctx.createLinearGradient(0, 0, w, h);
    if (variant === 0) {
        tint.addColorStop(0, "rgba(14, 18, 30, 0.40)");
        tint.addColorStop(1, "rgba(8, 10, 20, 0.56)");
    } else if (variant === 1) {
        tint.addColorStop(0, rgba(THEME.a, 0.14));
        tint.addColorStop(0.5, "rgba(12, 16, 28, 0.44)");
        tint.addColorStop(1, rgba(THEME.b, 0.16));
    } else {
        tint.addColorStop(0, "rgba(10, 12, 24, 0.36)");
        tint.addColorStop(1, "rgba(24, 16, 36, 0.54)");
    }
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

function drawGlassPanel(ctx, x, y, w, h, r, accent = THEME.a, opacity = 0.22) {
    ctx.save();
    roundRectPath(ctx, x, y, w, h, r);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, `rgba(255, 255, 255, ${opacity})`);
    g.addColorStop(1, `rgba(14, 18, 32, ${Math.min(0.65, opacity + 0.30)})`);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = rgba(accent, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
}

function drawFrame(ctx, w, h) {
    roundRectPath(ctx, 26, 26, w - 52, h - 52, 36);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
}

function drawCircleAvatar(ctx, img, x, y, r, ringColor) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r + 12, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fill();
    ctx.strokeStyle = rgba(ringColor, 0.85);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
        const s = Math.max((2 * r) / img.width, (2 * r) / img.height);
        const iw = img.width * s;
        const ih = img.height * s;
        ctx.drawImage(img, x - iw / 2, y - ih / 2, iw, ih);
    } else {
        ctx.fillStyle = rgba(ringColor, 0.35);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3.5;
    ctx.stroke();
}

function drawColoredText(ctx, text, x, y, color, size, maxW, align = "left", weight = "bold") {
    ctx.save();
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    const fitted = fitText(ctx, text, maxW, size, weight, Math.max(22, Math.floor(size * 0.55)));
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = color;
    ctx.fillText(fitted, x, y);
    ctx.restore();
}

function drawInfoBox(ctx, x, y, w, h, label, value, accent, valueColor, avatarImg) {
    drawGlassPanel(ctx, x, y, w, h, 26, accent, 0.24);

    // Left accent bar
    ctx.save();
    roundRectPath(ctx, x + 18, y + 22, 8, h - 44, 4);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();

    const avatarSize = avatarImg ? Math.min(96, h - 34) : 0;
    const avatarR = avatarSize / 2;
    const textMaxW = w - 64 - (avatarImg ? avatarSize + 24 : 0);

    drawColoredText(ctx, label, x + 44, y + h * 0.30, accent, 24, textMaxW, "left", "bold");
    drawColoredText(ctx, value, x + 44, y + h * 0.68, valueColor, 44, textMaxW, "left", "bold");

    if (avatarImg) {
        drawCircleAvatar(ctx, avatarImg, x + w - avatarR - 24, y + h / 2, avatarR, accent);
    }
}

function drawCreditFooter(ctx, x, y) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    setFont(ctx, 30, "bold");
    ctx.shadowColor = "rgba(0,0,0,0.75)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = THEME.a;
    ctx.fillText(`Created By ${CREDIT_NAME}`, x, y);
    ctx.restore();
}

async function createWelcomeCard(d) {
    const W = 1600;
    const H = 900;
    const variant = typeof d.variant === "number" ? d.variant % 3 : Math.floor(Math.random() * 3);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext("2d");

    const safeUserName = sanitizeDisplayName(d.userName);
    const safeAdderName = sanitizeDisplayName(d.adderName);

    drawControlCenterBackground(ctx, W, H, d.userImg, variant);
    drawFrame(ctx, W, H);

    if (variant === 0) {
        // Primary design (Classic iPhone CC Grid - no group name inside card)
        drawGlassPanel(ctx, 100, 64, W - 200, 138, 34, THEME.a, 0.22);
        drawColoredText(ctx, "WELCOME", W / 2, 133, THEME.a, 86, W - 260, "center", "bold");

        drawGlassPanel(ctx, 100, 232, 415, 535, 36, THEME.b, 0.24);
        drawCircleAvatar(ctx, d.userImg, 307, 405, 132, THEME.b);
        drawColoredText(ctx, safeUserName, 307, 595, "#ffffff", 44, 365, "center", "bold");
        drawColoredText(ctx, `${ordinal(d.memberCount)} MEMBER`, 307, 685, THEME.d, 34, 365, "center", "bold");

        drawInfoBox(ctx, 545, 232, 955, 162, "TOTAL MEMBERS", String(d.memberCount), THEME.a, THEME.a, null);
        drawInfoBox(ctx, 545, 418, 955, 166, "ADDED BY", safeAdderName, THEME.b, "#ffd6f5", d.adderImg);
        drawInfoBox(ctx, 545, 608, 955, 159, "JOINED ON", `${d.dateStr}  |  ${d.timeStr}`, THEME.c, THEME.d, null);
    } else if (variant === 1) {
        // Glass Design 2: Split layout with large adder & member avatars
        drawGlassPanel(ctx, 100, 64, 945, 700, 36, THEME.a, 0.20);
        drawColoredText(ctx, "WELCOME", 572, 135, THEME.a, 78, 860, "center", "bold");

        drawInfoBox(ctx, 140, 210, 865, 160, "TOTAL MEMBERS", String(d.memberCount), THEME.a, THEME.a, null);
        drawInfoBox(ctx, 140, 395, 865, 175, "ADDED BY", safeAdderName, THEME.b, "#ffd6f5", d.adderImg);
        drawInfoBox(ctx, 140, 595, 865, 145, "JOINED ON", `${d.dateStr}  |  ${d.timeStr}`, THEME.c, THEME.d, null);

        drawGlassPanel(ctx, 1075, 64, 425, 700, 36, THEME.b, 0.24);
        drawCircleAvatar(ctx, d.userImg, 1287, 295, 148, THEME.b);
        drawColoredText(ctx, safeUserName, 1287, 520, "#ffffff", 46, 375, "center", "bold");
        drawColoredText(ctx, `${ordinal(d.memberCount)} MEMBER`, 1287, 635, THEME.d, 36, 375, "center", "bold");
    } else {
        // Glass Design 3: Centered Hero + Colored Pills
        drawGlassPanel(ctx, 180, 62, W - 360, 445, 38, THEME.a, 0.22);
        drawCircleAvatar(ctx, d.userImg, W / 2, 205, 118, THEME.a);
        drawColoredText(ctx, "WELCOME", W / 2, 365, THEME.a, 74, 1000, "center", "bold");
        drawColoredText(ctx, safeUserName, W / 2, 445, "#ffffff", 46, 1060, "center", "bold");

        drawInfoBox(ctx, 180, 535, 385, 155, "MEMBER RANK", ordinal(d.memberCount), THEME.d, THEME.d, null);
        drawInfoBox(ctx, 595, 535, 455, 155, "ADDED BY", safeAdderName, THEME.b, "#ffd6f5", d.adderImg);
        drawInfoBox(ctx, 1080, 535, 340, 155, "TOTAL", String(d.memberCount), THEME.a, THEME.a, null);

        drawGlassPanel(ctx, 180, 712, W - 360, 74, 24, THEME.c, 0.22);
        drawColoredText(ctx, `JOINED ON: ${d.dateStr}  |  ${d.timeStr}`, W / 2, 749, "#ffffff", 32, W - 420, "center", "bold");
    }

    drawCreditFooter(ctx, W / 2, 842);
    return canvas.toBuffer("image/png");
}

async function getGroupInfo(api, threadID, threadData) {
    let info = null;
    try {
        info = await api.getThreadInfo(threadID);
    } catch (e) { }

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

    setTimeout(() => fs.remove(filePath).catch(() => { }), 10000);
}

module.exports = {
    config: {
        name: "welcome",
        version: "7.0",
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
        const dataAddedParticipants = event.logMessageData.addedParticipants || [];
        const botID = api.getCurrentUserID();

        // Only member welcome system (skip bot self-join)
        const memberParticipants = dataAddedParticipants.filter((item) => item.userFbId != botID);
        if (memberParticipants.length === 0) return;

        if (!global.temp.welcomeEvent[threadID])
            global.temp.welcomeEvent[threadID] = {
                joinTimeout: null,
                dataAddedParticipants: []
            };

        global.temp.welcomeEvent[threadID].dataAddedParticipants.push(...memberParticipants);
        clearTimeout(global.temp.welcomeEvent[threadID].joinTimeout);

        global.temp.welcomeEvent[threadID].joinTimeout = setTimeout(async function () {
            const threadData = await threadsData.get(threadID);
            if (threadData.settings.sendWelcomeMessage == false) {
                delete global.temp.welcomeEvent[threadID];
                return;
            }

            const addedParticipants = global.temp.welcomeEvent[threadID].dataAddedParticipants;
            const dataBanned = threadData.data.banned_ban || [];
            const userNames = [];
            const mentions = [];

            for (const user of addedParticipants) {
                if (dataBanned.some((item) => item.id == user.userFbId))
                    continue;
                const cleanName = sanitizeDisplayName(user.fullName);
                userNames.push(cleanName);
                mentions.push({ tag: cleanName, id: user.userFbId });
            }

            if (userNames.length === 0) {
                delete global.temp.welcomeEvent[threadID];
                return;
            }

            const group = await getGroupInfo(api, threadID, threadData);
            const threadName = sanitizeDisplayName(group.name);
            const adderID = event.author;

            const [userAvatar, adderAvatar, adderNameRaw] = await Promise.all([
                usersData.getAvatarUrl(addedParticipants[0].userFbId),
                usersData.getAvatarUrl(adderID),
                usersData.getName(adderID)
            ]);

            const adderName = sanitizeDisplayName(adderNameRaw || "Unknown");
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

                const displayName = userNames.length > 1
                    ? `${userNames[0]} +${userNames.length - 1}`
                    : userNames[0];

                const buffer = await createWelcomeCard({
                    userImg,
                    adderImg,
                    userName: displayName,
                    adderName,
                    memberCount: group.memberCount,
                    dateStr,
                    timeStr,
                    variant: Math.floor(Math.random() * 3)
                });

                await sendCard(message, buffer, welcomeMessage, mentions);
            } catch (error) {
                console.error("[WELCOME] Card creation error:", error);
                await message.send({
                    body: welcomeMessage,
                    mentions
                });
            }

            delete global.temp.welcomeEvent[threadID];
        }, 400);
    }
};

module.exports.createWelcomeCard = createWelcomeCard;
