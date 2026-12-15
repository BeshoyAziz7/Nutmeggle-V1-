#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('node:readline/promises');

const root = process.cwd();
const oldDirs = ['src', 'scripts'];
const exampleDir = 'example';
const newAppDir = 'src/app';
const exampleDirPath = path.join(root, exampleDir);
const RESET_PHRASE = 'RESET';
const exampleAssets = [
  'expo-badge.png',
  'expo-badge-white.png',
  'expo-logo.png',
  'logo-glow.png',
  'react-logo.png',
  'react-logo@2x.png',
  'react-logo@3x.png',
  'tutorial-web.png',
  'tabIcons',
];

const indexContent = `import { Text, View, StyleSheet } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text>Edit src/app/index.tsx to edit this screen.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
`;

const layoutContent = `import { Stack } from "expo-router";

export default function RootLayout() {
  return <Stack />;
}
`;

function createPrompter() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const buffered = [];
  let waiting = null;
  let closed = false;

  rl.on('line', (line) => {
    if (waiting) {
      const pending = waiting;
      waiting = null;
      pending.resolve(line);
    } else {
      buffered.push(line);
    }
  });

  rl.on('close', () => {
    closed = true;
    if (waiting) {
      const pending = waiting;
      waiting = null;
      pending.reject(new Error('Input closed before an answer was given. Nothing was changed.'));
    }
  });

  return {
    ask(question) {
      process.stdout.write(question);
      if (buffered.length > 0) {
        return Promise.resolve(buffered.shift() ?? '');
      }
      if (closed) {
        return Promise.reject(
          new Error('Input closed before an answer was given. Nothing was changed.')
        );
      }
      return new Promise((resolve, reject) => {
        waiting = { resolve, reject };
      });
    },
    close() {
      rl.close();
    },
  };
}

async function askMode(prompt) {
  const answer = (
    await prompt.ask(
      'Do you want to move existing files to /example instead of deleting them? (Y/n): '
    )
  )
    .trim()
    .toLowerCase();

  if (answer === '' || answer === 'y' || answer === 'yes') {
    return true;
  }
  if (answer === 'n' || answer === 'no') {
    return false;
  }
  throw new Error(`Invalid input "${answer}". Please enter 'Y' or 'N'.`);
}

async function moveDirectories(move) {
  if (move) {
    if (fs.existsSync(exampleDirPath)) {
      throw new Error(
        `/${exampleDir} already exists. Remove or rename it first so nothing is overwritten.`
      );
    }
    await fs.promises.mkdir(path.join(exampleDirPath, 'assets/images'), { recursive: true });
    console.log(`📁 /${exampleDir} directory created.`);
  }

  for (const dir of oldDirs) {
    const oldDirPath = path.join(root, dir);
    if (fs.existsSync(oldDirPath)) {
      if (move) {
        const newDirPath = path.join(root, exampleDir, dir);
        await fs.promises.rename(oldDirPath, newDirPath);
        console.log(`➡️ /${dir} moved to /${exampleDir}/${dir}.`);
      } else {
        await fs.promises.rm(oldDirPath, { recursive: true, force: true });
        console.log(`❌ /${dir} deleted.`);
      }
    } else {
      console.log(`➡️ /${dir} does not exist, skipping.`);
    }
  }

  for (const asset of exampleAssets) {
    const assetPath = path.join(root, 'assets/images', asset);
    if (fs.existsSync(assetPath)) {
      if (move) {
        const newAssetPath = path.join(exampleDirPath, 'assets/images', asset);
        await fs.promises.rename(assetPath, newAssetPath);
        console.log(`➡️ /assets/images/${asset} moved to /${exampleDir}/assets/images/${asset}.`);
      } else {
        await fs.promises.rm(assetPath, { recursive: true, force: true });
        console.log(`❌ /assets/images/${asset} deleted.`);
      }
    }
  }

  const newAppDirPath = path.join(root, newAppDir);
  await fs.promises.mkdir(newAppDirPath, { recursive: true });
  console.log('\n📁 New /src/app directory created.');

  const indexPath = path.join(newAppDirPath, 'index.tsx');
  await fs.promises.writeFile(indexPath, indexContent);
  console.log('📄 src/app/index.tsx created.');

  const layoutPath = path.join(newAppDirPath, '_layout.tsx');
  await fs.promises.writeFile(layoutPath, layoutContent);
  console.log('📄 src/app/_layout.tsx created.');

  console.log('\n✅ Project reset complete. Next steps:');
  console.log(
    `1. Run \`npx expo start\` to start a development server.\n2. Edit src/app/index.tsx to edit the main screen.\n3. Put all your application code in /src, only screens and layout files should be in /src/app.${
      move ? `\n4. Delete the /${exampleDir} directory when you're done referencing it.` : ''
    }`
  );
}

async function main() {
  if (!fs.existsSync(path.join(root, 'package.json'))) {
    throw new Error(
      `No package.json in ${root}. Run this script from the project root, not from /scripts.`
    );
  }

  if (!process.stdin.isTTY) {
    throw new Error('This script is interactive and needs a terminal. Nothing was changed.');
  }

  const prompt = createPrompter();

  try {
    const move = await askMode(prompt);
    const action = move ? 'MOVE' : 'PERMANENTLY DELETE';

    console.log(
      `\n⚠️  You are about to ${action} these paths:\n` +
        oldDirs.map((dir) => `   - /${dir}`).join('\n') +
        `\n   - demo files in /assets/images\n`
    );

    const confirmation = (
      await prompt.ask(`Type ${RESET_PHRASE} (exactly, case-sensitive) to continue: `)
    ).trim();

    if (confirmation !== RESET_PHRASE) {
      throw new Error(`Confirmation did not match "${RESET_PHRASE}". Nothing was changed.`);
    }

    await moveDirectories(move);
  } finally {
    prompt.close();
  }
}

main().catch((error) => {
  console.error(`\n❌ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
