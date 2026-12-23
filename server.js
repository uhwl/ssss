const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const LOG_FILE = path.join(__dirname, 'logs.json');

// ضروري عشان Render يمرر الـ IP الحقيقي للزائر
app.set('trust proxy', true);

// دالة لقراءة السجلات
function getLogs() {
    if (!fs.existsSync(LOG_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(LOG_FILE, 'utf8'));
    } catch {
        return [];
    }
}

// دالة لحفظ السجل
function saveLog(ip, userAgent) {
    const logs = getLogs();
    logs.push({
        ip: ip,
        userAgent: userAgent,
        time: new Date().toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' })
    });
    fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
}

// الصفحة الرئيسية (اللي ترسلها للناس)
app.get('/', (req, res) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'] || 'Unknown';
    
    saveLog(ip, userAgent);

    res.send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>مرحباً</title>
            <style>
                body { font-family: sans-serif; text-align: center; padding-top: 100px; background: #111; color: #fff; }
            </style>
        </head>
        <body>
            <h1>أهلاً بك!</h1>
            <p>تم تحميل الصفحة بنجاح.</p>
        </body>
        </html>
    `);
});

// صفحة عرض السجلات (خاصة بك)
// غير كلمة "mysecret123" لأي كلمة سر تبيها
app.get('/admin-logs', (req, res) => {
    if (req.query.key !== 'mysecret123') {
        return res.status(403).send('ممنوع الدخول');
    }

    const logs = getLogs().reverse(); // الأحدث أولاً
    let rows = logs.map(log => `
        <tr>
            <td>${log.ip}</td>
            <td>${log.time}</td>
            <td style="font-size: 12px; color: #aaa;">${log.userAgent}</td>
        </tr>
    `).join('');

    res.send(`
        <!DOCTYPE html>
        <html lang="ar" dir="rtl">
        <head>
            <meta charset="UTF-8">
            <title>سجل الزوار</title>
            <style>
                body { font-family: monospace; background: #0d1117; color: #c9d1d9; padding: 20px; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #30363d; padding: 10px; text-align: right; }
                th { background: #161b22; color: #58a6ff; }
            </style>
        </head>
        <body>
            <h2>سجل الـ IP (${logs.length})</h2>
            <table>
                <tr><th>IP Address</th><th>الوقت</th><th>الجهاز / المتصفح</th></tr>
                ${rows}
            </table>
        </body>
        </html>
    `);
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
