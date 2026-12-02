const major = Number(process.versions.node.split('.')[0]);

if (major !== 22) {
  console.error(
    `Unsupported Node.js version ${process.version}. This repository requires Node.js 22.x; use "nvm use" or the Node 22 Docker environment.`
  );
  process.exit(1);
}
