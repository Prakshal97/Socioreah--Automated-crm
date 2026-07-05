const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'backend', 'src');

// Moves
const moves = [
    { src: 'services/import.service.ts', dest: 'modules/leads/import.service.ts' },
    { src: 'services/lead.service.ts', dest: 'modules/leads/lead.service.ts' },
    { src: 'modules/ai/campaign.service.ts', dest: 'modules/campaigns/campaign.service.ts' },
    { src: 'modules/ai/email.service.ts', dest: 'infrastructure/smtp/email.service.ts' },
];

moves.forEach(m => {
    const srcPath = path.join(baseDir, m.src);
    const destPath = path.join(baseDir, m.dest);
    if (fs.existsSync(srcPath)) {
        if (!fs.existsSync(path.dirname(destPath))) {
            fs.mkdirSync(path.dirname(destPath), { recursive: true });
        }
        fs.renameSync(srcPath, destPath);
        console.log(`Moved ${srcPath} to ${destPath}`);
    }
});

// Fix App.ts
let appTsPath = path.join(baseDir, 'app.ts');
if (fs.existsSync(appTsPath)) {
    let content = fs.readFileSync(appTsPath, 'utf8');
    content = content.replace(/\.\/middleware\//g, './shared/middleware/');
    content = content.replace(/\.\/services\/auth\.service/g, './modules/auth/auth.service');
    content = content.replace(/\.\/jobs\/followup\.job/g, './infrastructure/jobs/followup.job');
    content = content.replace(/\.\/config\/database/g, './shared/config/database');
    fs.writeFileSync(appTsPath, content);
}

// Fix infrastructure/jobs/followup.job.ts
let jobTsPath = path.join(baseDir, 'infrastructure/jobs/followup.job.ts');
if (fs.existsSync(jobTsPath)) {
    let content = fs.readFileSync(jobTsPath, 'utf8');
    content = content.replace(/\.\/email\.service/g, '../smtp/email.service');
    fs.writeFileSync(jobTsPath, content);
}

// Fix modules/ai/ai.service.ts
let aiSvcPath = path.join(baseDir, 'modules/ai/ai.service.ts');
if (fs.existsSync(aiSvcPath)) {
    let content = fs.readFileSync(aiSvcPath, 'utf8');
    content = content.replace(/\.\.\/config\/openai/g, '../../shared/config/openai');
    fs.writeFileSync(aiSvcPath, content);
}

// Fix auth.service.ts
let authSvcPath = path.join(baseDir, 'modules/auth/auth.service.ts');
if (fs.existsSync(authSvcPath)) {
    let content = fs.readFileSync(authSvcPath, 'utf8');
    content = content.replace(/\.\.\/utils\/jwt/g, '../../shared/utils/jwt');
    fs.writeFileSync(authSvcPath, content);
}

// Fix campaigns.controller.ts
let campCtrlPath = path.join(baseDir, 'modules/campaigns/campaigns.controller.ts');
if (fs.existsSync(campCtrlPath)) {
    let content = fs.readFileSync(campCtrlPath, 'utf8');
    // nothing to replace if it is already `./campaign.service` and now it exists there
}

// Fix leadFinder.controller.ts
let lfCtrlPath = path.join(baseDir, 'modules/leadFinder/leadFinder.controller.ts');
if (fs.existsSync(lfCtrlPath)) {
    let content = fs.readFileSync(lfCtrlPath, 'utf8');
    content = content.replace(/\.\.\/services\/leadFinder\/leadFinder\.service/g, './leadFinder/leadFinder.service');
    fs.writeFileSync(lfCtrlPath, content);
}

// Fix leadAnalysis.service.ts
let laSvcPath = path.join(baseDir, 'modules/leadFinder/leadFinder/leadAnalysis.service.ts');
if (fs.existsSync(laSvcPath)) {
    let content = fs.readFileSync(laSvcPath, 'utf8');
    content = content.replace(/\.\.\/\.\.\/config\/openai/g, '../../../shared/config/openai');
    fs.writeFileSync(laSvcPath, content);
}

// Fix leads.controller.ts
let leadsCtrlPath = path.join(baseDir, 'modules/leads/leads.controller.ts');
if (fs.existsSync(leadsCtrlPath)) {
    let content = fs.readFileSync(leadsCtrlPath, 'utf8');
    // already imports `./lead.service` which we just moved here!
}

// Fix settings.controller.ts
let settingsCtrlPath = path.join(baseDir, 'modules/settings/settings.controller.ts');
if (fs.existsSync(settingsCtrlPath)) {
    let content = fs.readFileSync(settingsCtrlPath, 'utf8');
    content = content.replace(/\.\/email\.service/g, '../../infrastructure/smtp/email.service');
    fs.writeFileSync(settingsCtrlPath, content);
}

// Fix routes/index.ts
let indexTsPath = path.join(baseDir, 'routes/index.ts');
if (fs.existsSync(indexTsPath)) {
    let content = fs.readFileSync(indexTsPath, 'utf8');
    content = content.replace(/\.\.\/modules\/emails\/emails\.routes/g, '../modules/ai/emails.routes');
    fs.writeFileSync(indexTsPath, content);
}

console.log("Fixed second pass imports.");
