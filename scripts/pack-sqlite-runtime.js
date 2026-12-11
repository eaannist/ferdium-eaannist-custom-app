const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const builderRequire = createRequire(
  require.resolve('electron-builder/package.json'),
);
const { Pickle } = builderRequire('@electron/asar/lib/pickle');
const { readArchiveHeaderSync } = builderRequire('@electron/asar/lib/disk');
const { readAsarHeader } = builderRequire('app-builder-lib/out/asar/asar');
const { NtExecutable, NtExecutableResource } = builderRequire('resedit');

const BLOCK_SIZE = 4 * 1024 * 1024;
const STRING_WIDTH_DIR = path.join(
  __dirname,
  '..',
  'node_modules',
  '.pnpm',
  'string-width@4.2.3',
  'node_modules',
  'string-width',
);

function fileIntegrity(buffer) {
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  const blocks = [];

  for (
    let offset = 0;
    offset < buffer.length || blocks.length === 0;
    offset += BLOCK_SIZE
  ) {
    blocks.push(
      crypto
        .createHash('sha256')
        .update(buffer.subarray(offset, offset + BLOCK_SIZE))
        .digest('hex'),
    );
    if (buffer.length === 0) {
      break;
    }
  }

  return {
    algorithm: 'SHA256',
    hash,
    blockSize: BLOCK_SIZE,
    blocks,
  };
}

function addFile(root, relativePath, buffer, offset) {
  const parts = relativePath.split('/');
  const fileName = parts.pop();
  let directory = root;

  for (const part of parts) {
    directory.files[part] = directory.files[part] || { files: {} };
    directory = directory.files[part];
  }

  directory.files[fileName] = {
    size: buffer.length,
    offset: String(offset),
    integrity: fileIntegrity(buffer),
  };
}

function collectPackage(packageDir, archivePath, files) {
  const sourceDir = fs.realpathSync(packageDir);

  const visit = (directory, relativeDirectory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name !== 'node_modules') {
        const source = path.join(directory, entry.name);
        const relative = relativeDirectory
          ? `${relativeDirectory}/${entry.name}`
          : entry.name;

        if (entry.isDirectory()) {
          visit(source, relative);
        } else if (entry.isFile()) {
          files.push({
            archivePath: `${archivePath}/${relative}`,
            data: fs.readFileSync(source),
          });
        }
      }
    }
  };

  visit(sourceDir, '');

  const manifest = JSON.parse(
    fs.readFileSync(path.join(sourceDir, 'package.json'), 'utf8'),
  );

  for (const dependency of Object.keys(manifest.dependencies || {})) {
    const dependencyManifest = require.resolve(`${dependency}/package.json`, {
      paths: [sourceDir],
    });
    collectPackage(
      path.dirname(dependencyManifest),
      `${archivePath}/node_modules/${dependency}`,
      files,
    );
  }
}

function insertStringWidth(archivePath) {
  const { header, headerSize } = readArchiveHeaderSync(archivePath);
  const modules = header.files.node_modules.files;

  if (modules['string-width']) {
    return;
  }

  const files = [];
  collectPackage(STRING_WIDTH_DIR, 'node_modules/string-width', files);

  const stat = fs.statSync(archivePath);
  const dataStart = 8 + headerSize;
  let offset = stat.size - dataStart;

  for (const file of files) {
    addFile(header, file.archivePath, file.data, offset);
    offset += file.data.length;
  }

  const headerPickle = Pickle.createEmpty();
  headerPickle.writeString(JSON.stringify(header));
  const headerBuf = headerPickle.toBuffer();
  const sizePickle = Pickle.createEmpty();
  sizePickle.writeUInt32(headerBuf.length);
  const sizeBuf = sizePickle.toBuffer();
  const temporaryPath = `${archivePath}.tmp`;
  const input = fs.openSync(archivePath, 'r');
  const output = fs.openSync(temporaryPath, 'w');

  try {
    fs.writeSync(output, sizeBuf);
    fs.writeSync(output, headerBuf);

    const chunk = Buffer.alloc(1024 * 1024);
    let position = dataStart;

    while (position < stat.size) {
      const read = fs.readSync(
        input,
        chunk,
        0,
        Math.min(chunk.length, stat.size - position),
        position,
      );
      if (read === 0) {
        break;
      }
      fs.writeSync(output, chunk, 0, read);
      position += read;
    }

    for (const file of files) {
      fs.writeSync(output, file.data);
    }
  } finally {
    fs.closeSync(input);
    fs.closeSync(output);
  }

  fs.renameSync(temporaryPath, archivePath);
}

async function replaceAsarIntegrity(executablePath, archivePath) {
  const hash = crypto.createHash('sha256');
  const { header } = await readAsarHeader(archivePath);
  hash.update(header);

  const payload = Buffer.from(
    JSON.stringify([
      {
        file: path.win32.normalize('resources/app.asar'),
        alg: 'SHA256',
        value: hash.digest('hex'),
      },
    ]),
  );
  const executable = NtExecutable.from(fs.readFileSync(executablePath));
  const resource = NtExecutableResource.from(executable);
  const entry = resource.entries.find(item => {
    if (!item.bin) {
      return false;
    }
    return Buffer.from(item.bin).toString('utf8').includes('app.asar');
  });

  if (!entry) {
    throw new Error(`Asar integrity resource missing in ${executablePath}`);
  }

  entry.bin = payload;
  resource.outputResource(executable);
  fs.writeFileSync(executablePath, Buffer.from(executable.generate()));
}

module.exports = async function packSqliteRuntime(context) {
  if (context.electronPlatformName !== 'win32') {
    return;
  }

  const archivePath = path.join(context.appOutDir, 'resources', 'app.asar');
  insertStringWidth(archivePath);

  const executablePath = path.join(
    context.appOutDir,
    `${context.packager.appInfo.productFilename}.exe`,
  );
  await replaceAsarIntegrity(executablePath, archivePath);
};
