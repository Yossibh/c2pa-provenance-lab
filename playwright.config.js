import {defineConfig} from '@playwright/test';
export default defineConfig({workers:1,use:{baseURL:'http://127.0.0.1:4173/c2pa-provenance-lab/',launchOptions:{executablePath:process.env.CHROMIUM || undefined}},webServer:{command:'python3 scripts/serve.py',url:'http://127.0.0.1:4173/c2pa-provenance-lab/'}});
