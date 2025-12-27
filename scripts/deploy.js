const fs = require("fs");
const path = require("path");
const FtpDeploy = require("ftp-deploy");

// ─── Usage ──────────────────────────────────────────────────────────────────
//
//   npm run build             Build the Angular app (output: dist/medicalmeasures/browser)
//   npm run deploy            FTP deploy to all configured targets
//   npm run deploy:local      Copy build output to a local directory
//
//   Targets
//   -------
//   thehillengroup.net        FTP to /thehillengroup.net/portfolio/medicalmeasures/
//                             Live URL: https://thehillengroup.net/portfolio/medicalmeasures/
//
//   local                     Copies build output to LOCAL_DEST (see below).
//                             Useful for testing the production build against a
//                             local web server (e.g. Apache, nginx, Caddy) that
//                             serves from public/.
//
//   Configuration
//   -------------
//   1. Create .env.local in the project root with FTP credentials:
//        HG_FTP_USER=your_username
//        HG_FTP_PASS=your_password
//
//   2. The production build uses baseHref "/portfolio/medicalmeasures/" so
//      the app must be served from that path (both FTP and local).
//
//   3. To change the local output path, edit LOCAL_DEST below.
//
// ─────────────────────────────────────────────────────────────────────────────

// Load .env.local from project root
const envPath = path.resolve(__dirname, "../.env.local");
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, "utf8")
    .split("\n")
    .forEach((line) => {
      const [key, ...rest] = line.split("=");
      if (key && rest.length) process.env[key.trim()] = rest.join("=").trim();
    });
}

const LOCAL_ROOT = path.resolve(__dirname, "../dist/medicalmeasures/browser");
const LOCAL_DEST = path.resolve(__dirname, "../../thehillengroup-site/build/portfolio/medicalmeasures");

const targets = [
  {
    label: "thehillengroup.net",
    host: "ftp.thehillengroup.net",
    user: process.env.HG_FTP_USER,
    password: process.env.HG_FTP_PASS,
    remoteRoot: "/theHillenGroup/portfolio/medicalmeasures/",
  },
];

// ─── Local copy ─────────────────────────────────────────────────────────────

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function deployLocal() {
  if (!fs.existsSync(LOCAL_ROOT)) {
    console.error(`❌ Build output not found at ${LOCAL_ROOT}`);
    console.error('   Run "npm run build" first.');
    process.exit(1);
  }

  console.log(`\n📁 Copying build output to ${LOCAL_DEST}`);

  if (fs.existsSync(LOCAL_DEST)) {
    fs.rmSync(LOCAL_DEST, { recursive: true, force: true });
  }

  copyDirSync(LOCAL_ROOT, LOCAL_DEST);

  const count = fs.readdirSync(LOCAL_DEST, { recursive: true }).length;
  console.log(`✅ Copied ${count} files to ${LOCAL_DEST}`);
}

// ─── FTP deploy ─────────────────────────────────────────────────────────────

async function deployTo(target) {
  if (!target.user || !target.password) {
    console.error(`❌ Missing FTP credentials for ${target.label}.`);
    console.error("   Set HG_FTP_USER and HG_FTP_PASS in .env.local");
    process.exit(1);
  }

  const ftpDeploy = new FtpDeploy();

  ftpDeploy.on("uploading", (data) => {
    console.log(`  ↑ ${data.transferredFileCount}/${data.totalFilesCount} — ${data.filename}`);
  });

  const config = {
    user: target.user,
    password: target.password,
    host: target.host,
    port: 21,
    localRoot: LOCAL_ROOT,
    remoteRoot: target.remoteRoot,
    include: ["*", "**/*"],
    exclude: [],
    deleteRemote: true,
    forcePasv: true,
  };

  console.log(`\n📡 Deploying to ${target.label} → ${target.remoteRoot} at ${new Date().toLocaleString()}`);
  await ftpDeploy.deploy(config);
  console.log(`✅ Deployment to ${target.label} — done, at ${new Date().toLocaleString()}`);
}

// ─── Main ───────────────────────────────────────────────────────────────────

const arg = process.argv[2];

if (arg === "local") {
  deployLocal();
} else {
  if (!fs.existsSync(envPath)) {
    console.error("❌ .env.local not found. Create it with the credentials below.");
    console.error("   HG_FTP_USER, HG_FTP_PASS   — thehillengroup.net");
    process.exit(1);
  }

  const queue = arg
    ? targets.filter((t) => t.label.includes(arg))
    : targets;

  if (!queue.length) {
    console.error(`❌ No target matched "${arg}". Use "thehillengroup" or "local".`);
    process.exit(1);
  }

  (async () => {
    for (const target of queue) {
      await deployTo(target);
    }
    console.log(`\n🎉 All deployments complete. ${new Date().toLocaleString()}`);
  })().catch((err) => {
    console.error("❌ Deploy failed:", err);
    process.exit(1);
  });
}
