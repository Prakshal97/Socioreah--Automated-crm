const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, 'backend', 'src');

function fixImports(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            fixImports(fullPath);
        } else if (file.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let original = content;

            // Fix routes importing controllers
            // Example in auth.routes.ts: import { login } from '../controllers/auth.controller';
            // should become: import { login } from './auth.controller';
            content = content.replace(/from '\.\.\/controllers\/([a-zA-Z0-9_.-]+)'/g, "from './$1'");
            
            // Fix controllers importing services
            content = content.replace(/from '\.\.\/services\/([a-zA-Z0-9_.-]+)'/g, "from './$1'");

            // Fix index routes
            // src/routes/index.ts -> imports like './auth.routes' need to be '../modules/auth/auth.routes'
            if (fullPath.endsWith('routes\\index.ts') || fullPath.endsWith('routes/index.ts')) {
                content = content.replace(/from '\.\/([a-zA-Z0-9_.-]+)\.routes'/g, "from '../modules/$1/$1.routes'");
                content = content.replace(/from '\.\/emails\.routes'/g, "from '../modules/ai/emails.routes'");
            }
            
            // Missing shared imports
            content = content.replace(/from '\.\.\/types'/g, "from '../../shared/types'");
            content = content.replace(/from '\.\.\/utils\/response'/g, "from '../../shared/utils/response'");
            content = content.replace(/from '\.\.\/utils\/bcrypt'/g, "from '../../shared/utils/bcrypt'");
            content = content.replace(/from '\.\.\/utils\/templateEngine'/g, "from '../../shared/utils/templateEngine'");
            content = content.replace(/from '\.\.\/config\/database'/g, "from '../../shared/config/database'");
            content = content.replace(/from '\.\.\/config\/nodemailer'/g, "from '../../shared/config/nodemailer'");

            // Fix remaining relative paths for middleware in routes
            content = content.replace(/from '\.\.\/middleware\/([a-zA-Z0-9_.-]+)'/g, "from '../../shared/middleware/$1'");

            if (content !== original) {
                fs.writeFileSync(fullPath, content);
                console.log(`Fixed imports in ${fullPath}`);
            }
        }
    }
}

fixImports(baseDir);
