const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'backend', 'src');
const modulesDir = path.join(baseDir, 'modules');
const infraDir = path.join(baseDir, 'infrastructure');
const sharedDir = path.join(baseDir, 'shared');

// Create directories
[modulesDir, infraDir, sharedDir].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const features = [
    'auth', 'users', 'leads', 'campaigns', 'templates', 
    'settings', 'reports', 'tasks', 'analytics', 'ai', 'leadFinder'
];

// Create feature directories
features.forEach(feature => {
    const featureDir = path.join(modulesDir, feature);
    if (!fs.existsSync(featureDir)) fs.mkdirSync(featureDir, { recursive: true });
});

// Map of file types to their source directories
const dirs = {
    controllers: 'controllers',
    services: 'services',
    routes: 'routes'
};

// Move files to their feature directories
features.forEach(feature => {
    Object.keys(dirs).forEach(type => {
        const typeDir = path.join(baseDir, dirs[type]);
        if (fs.existsSync(typeDir)) {
            const files = fs.readdirSync(typeDir);
            files.forEach(file => {
                if (file.toLowerCase().includes(feature.toLowerCase())) {
                    const src = path.join(typeDir, file);
                    const dest = path.join(modulesDir, feature, file);
                    fs.renameSync(src, dest);
                    console.log(`Moved ${src} to ${dest}`);
                }
            });
        }
    });
});

// Also leadFinder has a sub-folder in services, let's move it entirely
const leadFinderServiceDir = path.join(baseDir, 'services', 'leadFinder');
if (fs.existsSync(leadFinderServiceDir)) {
    const files = fs.readdirSync(leadFinderServiceDir);
    files.forEach(file => {
        const src = path.join(leadFinderServiceDir, file);
        const dest = path.join(modulesDir, 'leadFinder', file);
        fs.renameSync(src, dest);
        console.log(`Moved ${src} to ${dest}`);
    });
    fs.rmdirSync(leadFinderServiceDir);
}

// Move shared and infrastructure
const sharedDirs = ['middleware', 'utils', 'types', 'config'];
sharedDirs.forEach(dir => {
    const src = path.join(baseDir, dir);
    const dest = path.join(sharedDir, dir);
    if (fs.existsSync(src)) {
        fs.renameSync(src, dest);
        console.log(`Moved ${src} to ${dest}`);
    }
});

const infraDirs = ['jobs'];
infraDirs.forEach(dir => {
    const src = path.join(baseDir, dir);
    const dest = path.join(infraDir, dir);
    if (fs.existsSync(src)) {
        fs.renameSync(src, dest);
        console.log(`Moved ${src} to ${dest}`);
    }
});
